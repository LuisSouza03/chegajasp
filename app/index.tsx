// app/index.tsx
import { BuscaLinhaSheet } from "@/src/components/BuscaLinhaSheet";
import { PosicaoLinha } from "@/src/models/sptrans.type";
import {
  buscarRotasPorTermo,
  buscarShapePorRota,
} from "@/src/services/gtfs.database";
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
  const [linhaSelecionada, setLinhaSelecionada] = useState<number | null>(null);
  const [corLinha, setCorLinha] = useState("#009B3A");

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
          strokeColor={corLinha}
          strokeWidth={4}
        />
      </MapView>
      <BuscaLinhaSheet
        onLinhaSelecionada={async (codigo, letreiro, sentido) => {
          try {
            setLinhaSelecionada(codigo);
            debugger;
            // 1. Busca posição dos ônibus na API SPTrans
            const response = await buscarPosicaoLinha(codigo);
            setOnibus(response.vs ?? []);

            // 2. Busca o route_id no GTFS pelo letreiro
            // O letreiro vem como "8000-10", buscamos no GTFS
            const rotas = await buscarRotasPorTermo(letreiro);
            if (rotas.length === 0) {
              console.warn("Rota não encontrada no GTFS:", letreiro);
              return;
            }

            const directionId = mapearSentidoSptransParaGtfs(sentido);

            // Pega a primeira rota encontrada (ida)
            const rota = rotas[0];
            setCorLinha(`#${rota.route_color}`);

            // 3. Busca o shape e desenha a polyline
            const shape = await buscarShapePorRota(rota.route_id, directionId);
            setPolyline(shape);

            // 4. Centraliza o mapa no primeiro ponto do shape
            if (shape.length > 0) {
              setRegiao({
                latitude: shape[0].latitude,
                longitude: shape[0].longitude,
                latitudeDelta: 0.05,
                longitudeDelta: 0.05,
              });
            }

            // 5. Usa a cor da linha do GTFS na polyline
            // (vamos precisar de um estado pra cor)
          } catch (error) {
            console.error("Erro ao selecionar linha:", error);
          }
        }}
      />
    </GestureHandlerRootView>
  );
}

function mapearSentidoSptransParaGtfs(sentido: number): 0 | 1 {
  return sentido === 1 ? 0 : 1;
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
