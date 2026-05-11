// app/index.tsx
import { BuscaLinhaSheet } from "@/src/components/BuscaLinhaSheet";
import { Linha, PosicaoLinha } from "@/src/models/sptrans.type";
import {
  buscarRotasPorTermo,
  buscarShapePorRota,
} from "@/src/services/gtfs.database";
import { buscarPosicaoLinha } from "@/src/services/sptrans.service";
import * as Location from "expo-location";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
} from "react-native";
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

type CoordenadaMapa = {
  latitude: number;
  longitude: number;
};

type LocalizacaoAtual = Awaited<
  ReturnType<typeof Location.getCurrentPositionAsync>
>;

export default function HomeScreen() {
  const colorScheme = useColorScheme();
  const [regiao, setRegiao] = useState(SE_SP);
  const [carregando, setCarregando] = useState(true);
  const [onibus, setOnibus] = useState<PosicaoLinha["vs"]>([]);
  const [linhaSelecionada, setLinhaSelecionada] = useState<number | null>(null);
  const [detalhesLinha, setDetalhesLinha] = useState<Linha | null>(null);
  const [buscandoPosicao, setBuscandoPosicao] = useState(false);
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
    try {
      // Tenta aquecer a sessao da SPTrans sem travar a abertura do app.
      void autenticar().catch((error) => {
        console.error("Erro ao autenticar na SPTrans:", error);
      });

      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status === "granted") {
        const location = (await Promise.race([
          Location.getCurrentPositionAsync({}),
          aguardar(10000),
        ])) as LocalizacaoAtual | null;

        if (location) {
          setRegiao({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
          });
        }
      }
    } catch (error) {
      console.error("Erro ao inicializar app:", error);
    } finally {
      setCarregando(false);
    }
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
        customMapStyle={colorScheme === "dark" ? MAPA_DARK_STYLE : []}
      >
        {onibus.map((bus) => (
          <Marker
            key={bus.p}
            coordinate={{
              latitude: bus.py,
              longitude: bus.px,
            }}
            image={require("../assets/bus.png")}
            flat
            anchor={{ x: 0.5, y: 0.5 }}
            rotation={calcularRotacaoOnibus(
              { latitude: bus.py, longitude: bus.px },
              polyline,
            )}
          />
        ))}

        <Polyline
          coordinates={polyline}
          strokeColor={corLinha}
          strokeWidth={4}
        />
      </MapView>

      {detalhesLinha && (
        <View style={styles.headerFloating}>
          <View style={styles.headerBadge}>
            <Text style={styles.headerBadgeText}>
              {detalhesLinha.lt}-{detalhesLinha.tl}
            </Text>
          </View>
          <View style={styles.headerInfo}>
            <Text style={styles.headerDestino} numberOfLines={1}>
              {detalhesLinha.sl === 1 ? detalhesLinha.tp : detalhesLinha.ts}
            </Text>
            <Text style={styles.headerOrigem} numberOfLines={1}>
              De: {detalhesLinha.sl === 1 ? detalhesLinha.ts : detalhesLinha.tp}
            </Text>
          </View>
        </View>
      )}

      {linhaSelecionada && (
        <TouchableOpacity
          style={styles.reloadButton}
          onPress={async () => {
            try {
              setBuscandoPosicao(true);
              const response = await buscarPosicaoLinha(linhaSelecionada);
              setOnibus(response.vs ?? []);
            } catch (e) {
              console.error(e);
            } finally {
              setBuscandoPosicao(false);
            }
          }}
          activeOpacity={0.8}
        >
          {buscandoPosicao ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.reloadIcon}>↻</Text>
          )}
        </TouchableOpacity>
      )}

      <BuscaLinhaSheet
        onLinhaSelecionada={async (linha) => {
          try {
            setLinhaSelecionada(linha.cl);
            setDetalhesLinha(linha);
            // 1. Busca posição dos ônibus na API SPTrans
            const response = await buscarPosicaoLinha(linha.cl);
            setOnibus(response.vs ?? []);

            // 2. Busca o route_id no GTFS pelo letreiro
            const rotas = await buscarRotasPorTermo(linha.lt);
            if (rotas.length === 0) {
              console.warn("Rota não encontrada no GTFS:", linha.lt);
              return;
            }

            const directionId = mapearSentidoSptransParaGtfs(linha.sl);

            // Pega a primeira rota encontrada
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

function calcularRotacaoOnibus(
  onibus: CoordenadaMapa,
  rota: CoordenadaMapa[],
): number {
  if (rota.length < 2) {
    // Mantem o icone "deitado" mesmo sem shape carregado.
    return 90;
  }

  let menorDistancia = Number.POSITIVE_INFINITY;
  let melhorSegmento: [CoordenadaMapa, CoordenadaMapa] | null = null;

  for (let i = 0; i < rota.length - 1; i++) {
    const inicio = rota[i];
    const fim = rota[i + 1];
    const distancia = distanciaAteSegmento(onibus, inicio, fim);

    if (distancia < menorDistancia) {
      menorDistancia = distancia;
      melhorSegmento = [inicio, fim];
    }
  }

  if (!melhorSegmento) {
    return 90;
  }

  return calcularAnguloSegmento(melhorSegmento[0], melhorSegmento[1]);
}

function distanciaAteSegmento(
  ponto: CoordenadaMapa,
  inicio: CoordenadaMapa,
  fim: CoordenadaMapa,
): number {
  const abx = fim.longitude - inicio.longitude;
  const aby = fim.latitude - inicio.latitude;
  const apx = ponto.longitude - inicio.longitude;
  const apy = ponto.latitude - inicio.latitude;
  const ab2 = abx * abx + aby * aby;

  if (ab2 === 0) {
    return Math.hypot(apx, apy);
  }

  const t = Math.max(0, Math.min(1, (apx * abx + apy * aby) / ab2));
  const projX = inicio.longitude + abx * t;
  const projY = inicio.latitude + aby * t;

  return Math.hypot(ponto.longitude - projX, ponto.latitude - projY);
}

function calcularAnguloSegmento(
  inicio: CoordenadaMapa,
  fim: CoordenadaMapa,
): number {
  const deltaX = fim.longitude - inicio.longitude;
  const deltaY = fim.latitude - inicio.latitude;
  const anguloRad = Math.atan2(deltaY, deltaX);

  return (anguloRad * 180) / Math.PI;
}

function aguardar(ms: number): Promise<null> {
  return new Promise((resolve) => setTimeout(() => resolve(null), ms));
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
  headerFloating: {
    position: "absolute",
    top: 50,
    left: 20,
    right: 20,
    backgroundColor: "#1A1A1A",
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 1,
    borderColor: "#2A2A2A",
  },
  headerBadge: {
    backgroundColor: "#009B3A",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 12,
  },
  headerBadgeText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 16,
    letterSpacing: 0.5,
  },
  headerInfo: {
    flex: 1,
  },
  headerDestino: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 2,
  },
  headerOrigem: {
    color: "#888",
    fontSize: 12,
    fontWeight: "500",
  },
  reloadButton: {
    position: "absolute",
    right: 20,
    bottom: 180,
    backgroundColor: "#009B3A",
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  reloadIcon: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "bold",
    marginTop: -2,
  },
});

const MAPA_DARK_STYLE = [
  {
    elementType: "geometry",
    stylers: [{ color: "#1d2c4d" }],
  },
  {
    elementType: "labels.text.fill",
    stylers: [{ color: "#8ec3b9" }],
  },
  {
    elementType: "labels.text.stroke",
    stylers: [{ color: "#1a3646" }],
  },
  {
    featureType: "administrative.country",
    elementType: "geometry.stroke",
    stylers: [{ color: "#4b6878" }],
  },
  {
    featureType: "administrative.land_parcel",
    elementType: "labels.text.fill",
    stylers: [{ color: "#64779e" }],
  },
  {
    featureType: "administrative.province",
    elementType: "geometry.stroke",
    stylers: [{ color: "#4b6878" }],
  },
  {
    featureType: "landscape.man_made",
    elementType: "geometry.stroke",
    stylers: [{ color: "#334e87" }],
  },
  {
    featureType: "landscape.natural",
    elementType: "geometry",
    stylers: [{ color: "#023e58" }],
  },
  {
    featureType: "poi",
    elementType: "geometry",
    stylers: [{ color: "#283d6a" }],
  },
  {
    featureType: "poi",
    elementType: "labels.text.fill",
    stylers: [{ color: "#6f9ba5" }],
  },
  {
    featureType: "poi",
    elementType: "labels.text.stroke",
    stylers: [{ color: "#1d2c4d" }],
  },
  {
    featureType: "poi.park",
    elementType: "geometry.fill",
    stylers: [{ color: "#023e58" }],
  },
  {
    featureType: "poi.park",
    elementType: "labels.text.fill",
    stylers: [{ color: "#3C7680" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#304a7d" }],
  },
  {
    featureType: "road",
    elementType: "labels.text.fill",
    stylers: [{ color: "#98a5be" }],
  },
  {
    featureType: "road",
    elementType: "labels.text.stroke",
    stylers: [{ color: "#1d2c4d" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#2c6675" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry.stroke",
    stylers: [{ color: "#255763" }],
  },
  {
    featureType: "road.highway",
    elementType: "labels.text.fill",
    stylers: [{ color: "#b0d5ce" }],
  },
  {
    featureType: "road.highway",
    elementType: "labels.text.stroke",
    stylers: [{ color: "#023e58" }],
  },
  {
    featureType: "transit",
    elementType: "labels.text.fill",
    stylers: [{ color: "#98a5be" }],
  },
  {
    featureType: "transit",
    elementType: "labels.text.stroke",
    stylers: [{ color: "#1d2c4d" }],
  },
  {
    featureType: "transit.line",
    elementType: "geometry.fill",
    stylers: [{ color: "#283d6a" }],
  },
  {
    featureType: "transit.station",
    elementType: "geometry",
    stylers: [{ color: "#3a4762" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#0e1626" }],
  },
  {
    featureType: "water",
    elementType: "labels.text.fill",
    stylers: [{ color: "#4e6d70" }],
  },
];
