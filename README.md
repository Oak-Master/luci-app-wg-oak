# WG Oak — OpenWrt Access Keeper (`luci-app-wg-oak`)

Painel moderno em **cards** estilo `wg-easy` nativo para **OpenWrt 24.10+ e 25.12+ (LuCI + ucode rpcd)** — sem Docker, sem Node.js e integrado diretamente ao `/etc/config/network`.

## Recursos
- **Cards de clientes com status ao vivo:** `Conectado` (indicador pulsante), `Offline` ou `Bloqueado`, último *handshake*, IP, origem remota e estatísticas `↓ Download` / `↑ Upload` atualizadas a cada 5s.
- **Criação em 1 clique (`+ Novo Cliente`):** aloca automaticamente o próximo IP `/32` livre na sub-rede, gera `PrivateKey`, `PublicKey` e `PresharedKey`, salva no UCI (`0600`) e aplica ao vivo via `wg set` + `ip route` **sem derrubar os demais clientes**.
- **Bloquear / Desbloquear instantâneo:** remove/re-adiciona o peer ao vivo no kernel e persiste `disabled='1'` no `/etc/config/network` (respeitado no reboot pelo `netifd`).
- **QR Code e Download `.conf`:** renderização nativa via `luci-lib-uqr` e exportação direta do `.conf`.
- **Compatível com qualquer tema LuCI:** Argon (claro e modo escuro), Material, Bootstrap e OpenWrt 2020.
- **Multi-interface e DDNS:** detecta automaticamente interfaces `proto='wireguard'` e endpoint DDNS/WAN.

---

## Requisitos
* OpenWrt 24.10 (`opkg`) ou OpenWrt 25.12+ (`apk`)
* Dependências (instaladas automaticamente pelos métodos abaixo):
  * `kmod-wireguard`, `wireguard-tools`, `luci-lib-uqr`, `rpcd`, `luci-base`, `ucode`
* Uma interface WireGuard configurada (ex.: `wg0` em `10.66.66.1/24`, porta `51820/udp`)

---

## Instalação

### Opção 1: Instalador Universal em 1 Comando (OpenWrt 24.10 `opkg` e 25.12+ `apk`)
```sh
wget -O /tmp/wg-oak.tar.gz https://github.com/Oak-Master/luci-app-wg-oak/releases/download/v1.0.0/wg-oak-1.0.0-universal.tar.gz && \
mkdir -p /tmp/wg-oak && tar -xzf /tmp/wg-oak.tar.gz -C /tmp/wg-oak --strip-components=1 && \
sh /tmp/wg-oak/install.sh && rm -rf /tmp/wg-oak /tmp/wg-oak.tar.gz
```

### Opção 2: Pacote Nativo `.ipk` (OpenWrt 24.10 `opkg`)
```sh
wget -O /tmp/luci-app-wg-oak.ipk https://github.com/Oak-Master/luci-app-wg-oak/releases/download/v1.0.0/luci-app-wg-oak_1.0.0_all.ipk
opkg update && opkg install /tmp/luci-app-wg-oak.ipk
rm -f /tmp/luci-app-wg-oak.ipk
```

Após instalar, acesse no LuCI: **Serviços → WG Oak** (dê `Ctrl + F5` se necessário).

---

## Configuração de Firewall (Zona VPN / WAN ↔ LAN)
1. Crie uma zona de firewall dedicada (ex.: `wg`) contendo a interface `wg0`:
   * **Entrada (`input`):** `REJECT` (adicione regra liberando porta `53` TCP/UDP e ICMP para a zona `wg`).
   * **Saída (`output`):** `ACCEPT`.
   * **Encaminhamento (`forward`):** libere `wg → wan` (internet) e `wg → lan` (acesso à rede local).
2. Adicione regra de entrada na zona `wan`: liberar UDP na porta de escuta da interface WireGuard (ex.: `51820`).

---

## Desinstalação
* Via instalador universal:
  ```sh
  sh /tmp/wg-oak/uninstall.sh
  ```
* Via `opkg`:
  ```sh
  opkg remove luci-app-wg-oak
  ```
