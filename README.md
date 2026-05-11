# 🚌 ChegaJá SP

**ChegaJá SP** é um aplicativo mobile de transporte público que oferece informações em tempo real sobre linhas de ônibus, paradas e previsões de chegada em São Paulo.

## 📱 Características

- ✅ **Busca de Linhas**: Procure linhas de ônibus pelo número ou letreiro
- 🗺️ **Localização em Tempo Real**: Veja onde estão os ônibus de cada linha no mapa
- 🛑 **Paradas**: Consulte todas as paradas de uma linha específica
- ⏱️ **Previsão de Chegada**: Saiba quando o próximo ônibus chega em cada parada
- 📱 **Multiplataforma**: Funciona em Android, iOS e Web
- 💾 **Banco de Dados Local**: Utiliza GTFS local para melhor desempenho
- 🔄 **Histórico**: Mantém histórico de linhas pesquisadas

## � Screenshots

| Tela Inicial | Busca de Linhas | Mapa em Tempo Real | Previsões |
|---|---|---|---|
| ![Home](assets/screenshots/home.jpeg) | ![Busca](assets/screenshots/busca-linhas.jpeg) | ![Mapa](assets/screenshots/mapa.jpeg) |

## �🛠️ Tecnologias

- **Framework**: [Expo](https://expo.dev) + [React Native](https://reactnative.dev)
- **Linguagem**: TypeScript
- **Roteamento**: [Expo Router](https://docs.expo.dev/router/introduction)
- **API**: Integração com SPTrans (dados de transporte público de SP)
- **Banco de Dados**: SQLite local (GTFS)
- **Mapa**: React Native Maps
- **Armazenamento**: AsyncStorage
- **UI Components**: Expo Vector Icons, Bottom Sheet

### 🛠️ Ferramentas de Desenvolvimento

- **TypeScript** - Tipagem estática
- **ESLint** - Análise e qualidade de código
- **Expo CLI** - Ferramentas de desenvolvimento
- **React Native Debugger** - Debugging da aplicação

## 🚀 Como Começar

### Pré-requisitos
- Node.js 16+
- npm ou yarn
- [Expo CLI](https://docs.expo.dev/get-started/installation/)

### Instalação

1. Clone o repositório
   ```bash
   git clone <repository-url>
   cd chegaja-sp
   ```

2. Instale as dependências
   ```bash
   npm install
   ```

3. Inicie o aplicativo
   ```bash
   npm start
   ```

### Executar em Diferentes Plataformas

- **Android**:
  ```bash
  npm run android
  ```

- **iOS**:
  ```bash
  npm run ios
  ```

- **Web**:
  ```bash
  npm run web
  ```

- **Expo Go** (desenvolvimento rápido):
  ```bash
  npm start
  ```
  Escaneie o código QR com o app Expo Go no seu celular.

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
