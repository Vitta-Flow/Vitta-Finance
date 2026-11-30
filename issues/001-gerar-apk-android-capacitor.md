# Issue #001 — Empacotar Vitta Flow e gerar APK Android via Capacitor

**Status:** Concluída (`app-debug.apk` gerado, instalado e testado no Android)  
**App ID sugerido:** `com.vittaflow.app`  
**Nome do App:** `Vitta Flow`  
**Ícone oficial:** `Content/Logo.png` (1080×1080)  
**Diretório web de build:** `dist`

---

## 1. Pré-requisitos no Windows
- [x] Instalar o **Android Studio** (inclui Android SDK e Gradle).
- [x] Garantir **JDK 17+** disponível no sistema (`java -version` — instalado Eclipse Temurin JDK 21).
- [x] Abrir o Android Studio pelo menos uma vez para concluir o download do **Android SDK** e **Android SDK Platform-Tools**.
- [x] Confirmar variáveis de ambiente (se necessário): `ANDROID_HOME` apontando para o SDK e `platform-tools` no `PATH`.

---

## 2. Configurar o Capacitor no projeto
Na raiz do projeto (`D:\Vitta Flow`):

```powershell
# Instalar Capacitor
npm install @capacitor/core @capacitor/cli @capacitor/android

# Inicializar configuração apontando para o build do Vite (dist)
npx cap init "Vitta Flow" "com.vittaflow.app" --web-dir dist

# Gerar o build web com as variáveis do Supabase (.env)
npm run build

# Criar o projeto nativo Android
npx cap add android
```

---

## 3. Gerar o ícone do aplicativo Android (`Content/Logo.png`)
Para aplicar o logo da Vitta Flow como ícone do launcher e splash screen do APK:

```powershell
npm install -D @capacitor/assets
New-Item -ItemType Directory -Force assets | Out-Null
Copy-Item "Content\Logo.png" "assets\icon-only.png" -Force
npx capacitor-assets generate --android --iconBackgroundColor '#8efe00' --splashBackgroundColor '#00020e'
```

*(Ajuste a cor de fundo se desejar; `Content/Logo.png` já tem fundo `#8efe00` e raio `#000830`.)*

---

## 4. Sincronizar e gerar o `.apk`
Sempre que alterar o código React/Vite ou `.env`:

```powershell
npm run build
npx cap sync android
```

### Gerar APK de teste (Debug) pelo terminal:
```powershell
cd android
.\gradlew assembleDebug
```
O APK será gerado em:
`android\app\build\outputs\apk\debug\app-debug.apk`

### Ou pelo Android Studio:
```powershell
npx cap open android
```
No menu: **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

---

## 5. Observações importantes
- **Supabase:** Como o `.env` já está configurado (`VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`), o `npm run build` embute automaticamente a conexão no APK.
- **CORS / Auth:** No painel do Supabase (*Authentication → URL Configuration*), mantenha o fluxo de login por e-mail/senha funcionando normalmente; o WebView do Capacitor roda em `https://localhost` (padrão no Android).
- **Publicação futura (Play Store):** Gerar keystore de assinatura e rodar `.\gradlew bundleRelease`.

---

## Checklist de conclusão
- [x] Android Studio + JDK instalados
- [x] Capacitor configurado (`capacitor.config.ts` e pasta `android/`)
- [x] Ícone Android gerado a partir de `Content/Logo.png`
- [x] `app-debug.apk` gerado em `android\app\build\outputs\apk\debug\app-debug.apk`
- [x] Testado no celular Android
