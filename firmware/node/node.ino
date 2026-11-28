// SiloControl: nodo sensor dentro de la silobolsa.
//
// CÓDIGO DE REFERENCIA, NO PROBADO EN UNA PLACA. Escrito durante el hackathon
// para mostrar el diseño del nodo. Ajustar pines, librerías y sensor al hardware real.
//
// Placa: ESP32 con radio LoRa integrada (Heltec WiFi LoRa 32 V3 o TTGO LoRa32).
// Ciclo: se despierta cada hora (o por interrupción del acelerómetro), mide CO2,
// temperatura, humedad, batería y movimiento, y transmite por LoRa punto a punto
// en 915 MHz. Si el gateway no confirma, guarda la lectura en flash y la reintenta
// en el próximo ciclo. Respaldo: si el gateway está caído (tormenta, sin luz o
// sin internet), el celular descarga lo guardado por Bluetooth (BLE) al pasar cerca.
//
// Paquete (el mismo JSON que muestra la simulación):
//   { "sensor": "B-07-S2", "t": 1796374800, "co2": 3851, "temp": 21.1, "hr": 62, "bat": 87, "mov": false }
// La nube deduplica por sensor@t, así que reenviar es seguro.
//
// Librerías: LoRa (sandeepmistry), ArduinoJson, Preferences/LittleFS (core ESP32).
// Sensor de CO2: NDIR de rango alto (tiene que medir bastante por encima de
// 12.000 ppm). Modelo concreto A CONFIRMAR contra la hoja de datos.

#include <Arduino.h>
#include <SPI.h>
#include <LoRa.h>
#include <ArduinoJson.h>
#include <LittleFS.h>
#include <esp_sleep.h>
#include <time.h>

// ---------- configuración ----------
#define SENSOR_ID       "B-07-S2"
#define LORA_FREQ       915E6          // banda ISM en Argentina
#define LORA_SS         18             // pines típicos TTGO LoRa32; cambiar según placa
#define LORA_RST        14
#define LORA_DIO0       26
#define ACCEL_INT_PIN   GPIO_NUM_33    // interrupción del acelerómetro (movimiento)
#define BAT_ADC_PIN     35
#define SLEEP_SECONDS   3600           // una lectura por hora
#define ACK_TIMEOUT_MS  1500
#define MAX_QUEUE       3000           // lecturas que el nodo guarda sin enlace
#define QUEUE_FILE      "/queue.jsonl"

RTC_DATA_ATTR uint32_t bootCount = 0;
RTC_DATA_ATTR bool movFlag = false;

// ---------- sensores (stubs a completar con el hardware elegido) ----------
float readCo2Ppm()   { /* TODO: leer el NDIR por UART o I2C */ return 3500; }
float readTempC()    { /* TODO: sensor de temperatura y humedad (I2C) */ return 21.0; }
float readHumidity() { /* TODO */ return 62; }
int readBatteryPct() {
  // Divisor resistivo 1:2 sobre el ADC. Calibrar con la batería real.
  float v = analogReadMilliVolts(BAT_ADC_PIN) * 2 / 1000.0;
  return constrain((int)((v - 3.3) / (4.2 - 3.3) * 100), 0, 100);
}

// ---------- cola en flash ----------
size_t queueCount() {
  File f = LittleFS.open(QUEUE_FILE, "r");
  if (!f) return 0;
  size_t n = 0;
  while (f.available()) if (f.read() == '\n') n++;
  f.close();
  return n;
}

void queuePush(const String& line) {
  if (queueCount() >= MAX_QUEUE) {
    // Descarta la lectura más vieja (misma regla que la simulación).
    File in = LittleFS.open(QUEUE_FILE, "r");
    File out = LittleFS.open("/tmp.jsonl", "w");
    in.readStringUntil('\n');
    while (in.available()) out.write(in.read());
    in.close(); out.close();
    LittleFS.remove(QUEUE_FILE);
    LittleFS.rename("/tmp.jsonl", QUEUE_FILE);
  }
  File f = LittleFS.open(QUEUE_FILE, "a");
  f.println(line);
  f.close();
}

// ---------- LoRa ----------
bool sendWithAck(const String& payload) {
  LoRa.beginPacket();
  LoRa.print(payload);
  LoRa.endPacket();
  LoRa.receive();
  unsigned long start = millis();
  while (millis() - start < ACK_TIMEOUT_MS) {
    int size = LoRa.parsePacket();
    if (size) {
      String ack = LoRa.readString();
      // El gateway responde "ACK <sensor>@<t>".
      if (ack.startsWith("ACK " SENSOR_ID)) return true;
    }
    delay(10);
  }
  return false;
}

/** Intenta mandar lo pendiente. Si algo falla, lo que queda sigue en la cola. */
void flushQueue() {
  File in = LittleFS.open(QUEUE_FILE, "r");
  if (!in) return;
  File rest = LittleFS.open("/rest.jsonl", "w");
  bool linkOk = true;
  while (in.available()) {
    String line = in.readStringUntil('\n');
    if (!line.length()) continue;
    if (linkOk && sendWithAck(line)) continue;
    linkOk = false;
    rest.println(line);
  }
  in.close(); rest.close();
  LittleFS.remove(QUEUE_FILE);
  LittleFS.rename("/rest.jsonl", QUEUE_FILE);
}

void setup() {
  Serial.begin(115200);
  bootCount++;
  LittleFS.begin(true);

  if (esp_sleep_get_wakeup_cause() == ESP_SLEEP_WAKEUP_EXT0) {
    // Despertó el acelerómetro: animal o golpe. Se informa en la lectura de esta hora.
    movFlag = true;
  }

  JsonDocument doc;
  doc["sensor"] = SENSOR_ID;
  doc["t"] = (uint32_t)time(nullptr);  // hora del RTC; el gateway la corrige si hace falta
  doc["co2"] = (int)readCo2Ppm();
  doc["temp"] = round(readTempC() * 10) / 10.0;
  doc["hr"] = (int)readHumidity();
  doc["bat"] = readBatteryPct();
  doc["mov"] = movFlag;
  String payload;
  serializeJson(doc, payload);
  movFlag = false;

  queuePush(payload);

  LoRa.setPins(LORA_SS, LORA_RST, LORA_DIO0);
  if (LoRa.begin(LORA_FREQ)) {
    LoRa.setSpreadingFactor(10);  // más alcance a cambio de velocidad
    flushQueue();
    LoRa.sleep();
  }
  // Gateway caído: la lectura queda en flash. Se reenvía cuando vuelva, o el celular la descarga por BLE
  // (servicio GATT no incluido en este sketch).

  esp_sleep_enable_ext0_wakeup(ACCEL_INT_PIN, 1);
  esp_sleep_enable_timer_wakeup((uint64_t)SLEEP_SECONDS * 1000000ULL);
  esp_deep_sleep_start();
}

void loop() {}
