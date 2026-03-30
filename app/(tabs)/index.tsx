import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { autenticar } from "../../src/services/api";

export default function HomeScreen() {
  const [status, setStatus] = useState<"aguardando" | "ok" | "erro">(
    "aguardando",
  );

  useEffect(() => {
    autenticar()
      .then((result) => {
        setStatus(result ? "ok" : "erro");
      })
      .catch(() => setStatus("erro"));
  }, []);

  return (
    <View style={styles.container}>
      {status === "aguardando" && (
        <Text style={styles.texto}>🔄 Autenticando...</Text>
      )}
      {status === "ok" && (
        <Text style={styles.texto}>✅ Autenticado com sucesso!</Text>
      )}
      {status === "erro" && (
        <Text style={styles.texto}>❌ Falha na autenticação</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },
  texto: {
    fontSize: 20,
    fontWeight: "bold",
  },
});
