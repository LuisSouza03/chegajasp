import AsyncStorage from '@react-native-async-storage/async-storage';
import BottomSheet, {
  BottomSheetTextInput,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Linha } from "../models/sptrans.type";
import { buscarLinhas } from "../services/sptrans.service";

interface Props {
  onLinhaSelecionada: (linha: Linha) => void;
}

export function BuscaLinhaSheet({ onLinhaSelecionada }: Props) {
  const bottomSheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ["18%", "55%", "90%"], []);

  const [termo, setTermo] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [resultados, setResultados] = useState<Linha[]>([]);
  const [historico, setHistorico] = useState<Linha[]>([]);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    AsyncStorage.getItem("@historico_linhas").then((data) => {
      if (data) {
        setHistorico(JSON.parse(data));
      }
    });
  }, []);


  async function buscar(text: string) {
    setTermo(text);
    if (text.length < 2) {
      setResultados([]);
      return;
    }
    try {
      setBuscando(true);
      setErro(null);

      const response = await buscarLinhas(text);
      setResultados(response);
    } catch (error: any) {
      console.error(error);
      setErro(
        error?.message ||
        "Erro ao buscar linhas. Verifique sua conexão e tente novamente."
      );
    } finally {
      setBuscando(false);
    }
  }

  return (
    <BottomSheet
      ref={bottomSheetRef}
      index={0}
      snapPoints={snapPoints}
      backgroundStyle={styles.sheet}
      handleIndicatorStyle={styles.indicator}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
    >
      <BottomSheetView style={styles.container}>
        {/* Header */}
        <Text style={styles.titulo}>Buscar Linha</Text>

        {/* Input */}
        <View style={styles.inputWrapper}>
          <Text style={styles.inputIcon}>🔍</Text>
          <BottomSheetTextInput
            style={styles.input}
            placeholder="Ex: 8000 ou Term. Lapa"
            placeholderTextColor="#666"
            value={termo}
            onChangeText={setTermo}
            onFocus={() => bottomSheetRef.current?.snapToIndex(2)}
            keyboardType="default"
            returnKeyType="search"
            onSubmitEditing={() => buscar(termo)}
          />
        </View>

        {/* Resultados */}
        {erro ? (
          <Text style={styles.errorText}>{erro}</Text>
        ) : buscando ? (
          <ActivityIndicator color="#009B3A" style={{ marginTop: 20 }} />
        ) : (
          <FlatList
            data={termo.length >= 2 ? resultados : historico}
            keyExtractor={(item) => item.cl.toString()}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 40 }}
            ListHeaderComponent={
              termo.length < 2 && historico.length > 0 ? (
                <Text style={styles.sectionTitle}>Buscados Recentemente</Text>
              ) : null
            }
            ListEmptyComponent={
              <Text style={styles.vazio}>
                {termo.length < 2 ? "Nenhum histórico de busca" : "Nenhuma linha encontrada"}
              </Text>
            }
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.card}
                onPress={() => {
                  onLinhaSelecionada(item);
                  bottomSheetRef.current?.snapToIndex(0);
                  
                  const novoHistorico = [item, ...historico.filter(h => h.cl !== item.cl)].slice(0, 10);
                  setHistorico(novoHistorico);
                  AsyncStorage.setItem("@historico_linhas", JSON.stringify(novoHistorico));
                }}
                activeOpacity={0.7}
              >
                <View style={styles.cardBadge}>
                  <Text style={styles.cardBadgeText}>
                    {item.lt}-{item.tl}
                  </Text>
                </View>
                <View style={styles.cardInfo}>
                  <Text style={styles.cardRota} numberOfLines={1}>
                    <Text style={styles.cardSeta}>De: </Text>
                    {item.sl === 1 ? item.ts : item.tp}
                  </Text>

                  <View style={styles.cardSetaRow}>
                    <Text style={styles.cardSeta}>Para:</Text>

                    <Text style={styles.cardRota} numberOfLines={1}>
                      {item.sl === 1 ? item.tp : item.ts}
                    </Text>
                  </View>
                </View>
                <Text style={styles.cardChevron}>›</Text>
              </TouchableOpacity>
            )}
          />
        )}
      </BottomSheetView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheet: {
    backgroundColor: "#111",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  indicator: {
    backgroundColor: "#444",
    width: 40,
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  titulo: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 16,
    letterSpacing: 0.3,
  },
  sectionTitle: {
    color: "#888",
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    marginBottom: 10,
    letterSpacing: 1,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1E1E1E",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#2A2A2A",
    marginBottom: 20,
  },
  inputIcon: {
    fontSize: 16,
    marginRight: 10,
  },
  input: {
    flex: 1,
    color: "#fff",
    fontSize: 16,
  },
  limpar: {
    color: "#666",
    fontSize: 16,
    paddingLeft: 10,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1A1A1A",
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#2A2A2A",
  },
  cardBadge: {
    backgroundColor: "#009B3A",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 12,
    minWidth: 72,
    alignItems: "center",
  },
  cardBadgeText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 13,
    letterSpacing: 0.5,
  },
  cardInfo: {
    flex: 1,
  },
  cardRota: {
    color: "#ccc",
    fontSize: 13,
    fontWeight: "500",
  },
  cardSetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  errorText: {
    color: "#FF6B6B",
    marginTop: 20,
    textAlign: "center",
  },
  cardSeta: {
    color: "#009B3A",
    fontSize: 13,
    fontWeight: "700",
  },
  cardChevron: {
    color: "#444",
    fontSize: 24,
    fontWeight: "300",
  },
  vazio: {
    color: "#555",
    textAlign: "center",
    marginTop: 40,
    fontSize: 15,
  },
});
