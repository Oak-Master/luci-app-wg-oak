# 🛡️ WG Oak — OpenWrt Access Keeper (`luci-app-wg-oak`)

**Transforme a interface web padrão do seu roteador OpenWrt em um painel WireGuard moderno em cards estilo `wg-easy` — 100% nativo no LuCI (`ucode` + `rpcd`), sem Docker, sem Node.js e integrado diretamente ao `/etc/config/network`.**

---

## ✨ Recursos Principais

- 📊 **Cards de Status ao Vivo & KPIs:** acompanhe em tempo real o total de clientes, quantos estão **Conectados** (indicador verde pulsante com *handshake* < 3 min), **Offline** ou **Bloqueados**, além de `↓ Download`, `↑ Upload`, último *handshake*, IP e origem remota (atualização automática a cada 5s).
- ⚡ **Criação de Clientes em 1 Clique (`+ Novo Cliente`):** aloca automaticamente o próximo IP `/32` livre na sub-rede, gera `PrivateKey`, `PublicKey` e `PresharedKey`, salva com permissão `0600` no UCI e aplica ao vivo via `wg set` + `ip route` **sem derrubar os demais clientes conectados**.
- 🚫 **Bloqueio e Desbloqueio Instantâneo:** revoga ou restaura o acesso de qualquer dispositivo ao vivo no kernel e persiste `disabled='1'` no `/etc/config/network` (respeitado pelo `netifd` após reinicializações).
- 📱 **QR Code Nativo & Exportação `.conf`:** geração instantânea de QR Code via `luci-lib-uqr` e download direto do arquivo `.conf` pronto para iOS, Android, Windows, Linux e macOS.
- 🎨 **Compatibilidade Multi-Tema (Claro e Escuro):** utiliza variáveis CSS escopadas com detecção automática de modo escuro do **Argon Theme** (`[data-darkmode="true"]` e `prefers-color-scheme: dark`), mantendo contraste perfeito também em **Bootstrap**, **Material** e **OpenWrt 2020**.
- 🌐 **Multi-Interface & DDNS Automático:** detecta automaticamente todas as interfaces `proto='wireguard'`, endpoint DDNS (`/etc/config/ddns`) ou IP público da WAN, com configurações padrão editáveis pelo painel.
- 🔄 **Persistência em Atualizações:** registra automaticamente todos os arquivos e `/etc/config/wg-oak` em `/etc/sysupgrade.conf`.

---

## 📋 Requisitos

| Item | Especificação |
| :--- | :--- |
| **Sistema** | OpenWrt **24.10** (`opkg`) ou **25.12+** (`apk`) |
| **Dependências** | `kmod-wireguard`, `wireguard-tools`, `luci-lib-uqr`, `rpcd`, `luci-base`, `ucode` *(instaladas automaticamente)* |
| **Rede** | Interface WireGuard configurada (ex.: `wg0` em `10.66.66.1/24`, porta `51820/udp`) |

---

## 🚀 Instalação Rápida (Recomendado — 1 Comando)

Funciona automaticamente no **OpenWrt 24.10 (`opkg`)** e **OpenWrt 25.12+ (`apk`)**, instalando todas as dependências, validando espaço livre em `/overlay` e registrando a persistência:

```sh
wget -O /tmp/wg-oak.tar.gz https://github.com/Oak-Master/luci-app-wg-oak/releases/download/v1.0.0/wg-oak-1.0.0-universal.tar.gz && \
mkdir -p /tmp/wg-oak && tar -xzf /tmp/wg-oak.tar.gz -C /tmp/wg-oak --strip-components=1 && \
sh /tmp/wg-oak/install.sh && rm -rf /tmp/wg-oak /tmp/wg-oak.tar.gz
```

Após concluir, acesse no LuCI: **Serviços → WG Oak** *(pressione `Ctrl + F5` se o cache do navegador ainda estiver ativo)*.

---

## 📦 Instalação via Pacote Nativo (`.ipk`)

Para **OpenWrt 24.10 (`opkg`)**, baixe o pacote da aba [**Releases**](../../releases/latest) e instale diretamente:

```sh
wget -O /tmp/luci-app-wg-oak.ipk https://github.com/Oak-Master/luci-app-wg-oak/releases/download/v1.0.0/luci-app-wg-oak_1.0.0_all.ipk
opkg update && opkg install /tmp/luci-app-wg-oak.ipk
rm -f /tmp/luci-app-wg-oak.ipk
```

---

## 🔧 Configuração Recomendada de Firewall (Zona VPN)

1. Crie uma zona de firewall dedicada (ex.: `wg`) contendo a interface `wg0`:
   - **Entrada (`input`):** `REJECT` *(adicione regra liberando porta `53` TCP/UDP e `ICMP` para a zona `wg`)*.
   - **Saída (`output`):** `ACCEPT`.
   - **Encaminhamento (`forward`):** libere `wg → wan` (internet) e `wg → lan` (acesso à rede local).
2. Na zona `wan`, adicione uma regra de entrada liberando **UDP** na porta de escuta do WireGuard (ex.: `51820`).
3. Em conexões **PPPoE**, recomenda-se manter **MTU `1412`** nas configurações do WG Oak.

---

## 🔒 Segurança

- **Zero shell interpolation no backend:** o serviço `luci.wg_oak` (`ucode` via `rpcd`) executa `wg` e `ip` apenas com arrays de argumentos validados por *allowlist* e grava chaves temporárias em `/var/run/wg-oak` (`0700`) com remoção imediata.
- **Segregação de leitura/escrita:** o polling `getState` nunca expõe `private_key` nem `preshared_key`; a geração de `.conf` (`getPeerConfig`) exige ACL de escrita autenticada no LuCI.
- **Controle de concorrência:** lock exclusivo em `/var/lock/luci-wg-oak.lock` impede colisão de IPs ao criar múltiplos clientes.

---

## 🗑️ Desinstalação

- **Via instalador universal:**
  ```sh
  wget -O /tmp/wg-oak.tar.gz https://github.com/Oak-Master/luci-app-wg-oak/releases/download/v1.0.0/wg-oak-1.0.0-universal.tar.gz && \
  mkdir -p /tmp/wg-oak && tar -xzf /tmp/wg-oak.tar.gz -C /tmp/wg-oak --strip-components=1 && \
  sh /tmp/wg-oak/uninstall.sh && rm -rf /tmp/wg-oak /tmp/wg-oak.tar.gz
  ```
- **Via `opkg`:**
  ```sh
  opkg remove luci-app-wg-oak
  ```
