// SiloControl: gateway LoRa de la red compartida.
//
// CÓDIGO DE REFERENCIA, NO PROBADO EN UNA PLACA. Escrito durante el hackathon.
//
// Lo instala la cooperativa o el acopio de la zona y lo comparten los productores.
// Placa: ESP32 con radio LoRa (misma familia que el nodo), alimentado y con
// internet por WiFi (router con Starlink o 4G). Recibe los paquetes de los nodos,
// confirma cada uno con "ACK <sensor>@<t>" y los reenvía a la nube con un POST HTTP.
// Si internet se cae, guarda en una cola en RAM y reintenta. La nube deduplica
// por sensor@t, así que un reenvío nunca duplica datos.

#include <Arduino.h>
#include <SPI.h>
#include <LoRa.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <vector>

#define WIFI_SSID     "cooperativa-planta"
#define WIFI_PASS     "cambiar"
#define CLOUD_URL     "https://api.silocontrol.example/lecturas"  // endpoint de ejemplo
#define LORA_FREQ     915E6
#define LORA_SS       18
#define LORA_RST      14
#define LORA_DIO0     26
#define MAX_PENDING   500

std::vector<String> pending;

bool postToCloud(const String& json) {
  if (WiFi.status() != WL_CONNECTED) return false;
  HTTPClient http;
  http.begin(CLOUD_URL);
  http.addHeader("Content-Type", "application/json");
  int code = http.POST(json);
  http.end();
  // 200 = guardada, 409 = ya estaba (duplicada): en los dos casos no hay que reintentar.
  return code == 200 || code == 201 || code == 409;
}

void setup() {
  Serial.begin(115200);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  LoRa.setPins(LORA_SS, LORA_RST, LORA_DIO0);
  while (!LoRa.begin(LORA_FREQ)) delay(1000);
  LoRa.setSpreadingFactor(10);
  LoRa.receive();
}

void loop() {
  int size = LoRa.parsePacket();
  if (size) {
    String payload = LoRa.readString();
    JsonDocument doc;
    if (!deserializeJson(doc, payload) && doc["sensor"].is<const char*>()) {
      String id = String((const char*)doc["sensor"]) + "@" + String((uint32_t)doc["t"]);
      doc["rssi"] = LoRa.packetRssi();
      String out;
      serializeJson(doc, out);

      // Confirmar enseguida: el nodo puede volver a dormir.
      LoRa.beginPacket();
      LoRa.print("ACK " + id);
      LoRa.endPacket();
      LoRa.receive();

      if (!postToCloud(out)) {
        if (pending.size() >= MAX_PENDING) pending.erase(pending.begin());
        pending.push_back(out);
      }
    }
  }

  // Reintento de lo pendiente cada 30 s.
  static unsigned long last = 0;
  if (!pending.empty() && millis() - last > 30000) {
    last = millis();
    while (!pending.empty() && postToCloud(pending.front())) pending.erase(pending.begin());
  }
  if (WiFi.status() != WL_CONNECTED && millis() - last > 30000) WiFi.reconnect();
}
