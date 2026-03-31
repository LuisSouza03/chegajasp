// app/index.tsx
import { BuscaLinhaSheet } from "@/src/components/BuscaLinhaSheet";
import { PosicaoLinha } from "@/src/models/sptrans.type";
import { getShapePoints } from "@/src/services/shapes.service";
import { buscarPosicaoLinha } from "@/src/services/sptrans.service";
import * as Location from "expo-location";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import MapView, { Marker, Polyline } from "react-native-maps";
import { autenticar } from "../src/services/api";

// Centro de SP (Sé) como fallback
const SE_SP = {
  latitude: -23.5505,
  longitude: -46.6333,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

export default function HomeScreen() {
  const [regiao, setRegiao] = useState(SE_SP);
  const [carregando, setCarregando] = useState(true);
  const [onibus, setOnibus] = useState<PosicaoLinha["vs"]>([]);
  const [linhaSelecionada] = useState<number | null>(null);

  const [polyline, setPolyline] = useState<any[]>([]);

  useEffect(() => {
    inicializar();
  }, []);

  useEffect(() => {
    if (!linhaSelecionada) return;

    const interval = setInterval(async () => {
      try {
        const response = await buscarPosicaoLinha(linhaSelecionada);
        setOnibus(response.vs);
      } catch (e) {
        console.error(e);
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [linhaSelecionada]);

  async function inicializar() {
    // Autentica na SPTrans
    await autenticar();

    // Pede permissão de GPS
    const { status } = await Location.requestForegroundPermissionsAsync();

    if (status === "granted") {
      const location = await Location.getCurrentPositionAsync({});
      setRegiao({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      });
    }
    // Se negado, fica no centro de SP mesmo

    setCarregando(false);
  }

  if (carregando) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#009B3A" />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={styles.container}>
      <MapView
        style={styles.mapa}
        initialRegion={regiao}
        showsUserLocation={true}
        showsMyLocationButton={true}
      >
        {onibus.map((bus) => (
          <Marker
            key={bus.p}
            coordinate={{
              latitude: bus.py,
              longitude: bus.px,
            }}
            image={require("../assets/bus.png")}
          />
        ))}

        <Polyline
          coordinates={polyline}
          strokeColor="#009B3A"
          strokeWidth={4}
        />
      </MapView>
      <BuscaLinhaSheet
        onLinhaSelecionada={async (codigo, letreiro) => {
          debugger;
          try {
            const response = await buscarPosicaoLinha(codigo);
            setOnibus(response.vs);

            const shapeId = "33117";

            // Buscar pontos da rota direto do SQLite (rápido!)
            const pontos = await getShapePoints(shapeId);

            // Mapear para formato do Polyline
            const coordinates = pontos.map((p) => ({
              latitude: p.latitude,
              longitude: p.longitude,
            }));

            // 🔹 5. Salvar polyline
            setPolyline(coordinates);
          } catch (error) {
            console.error("Erro ao buscar posições:", error);
          }
        }}
      />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  mapa: {
    flex: 1,
  },
  loading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
