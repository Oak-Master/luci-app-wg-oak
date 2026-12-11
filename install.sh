#!/bin/sh
set -e

SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
FILES_DIR="$SCRIPT_DIR/files"
DEPS="kmod-wireguard wireguard-tools luci-lib-uqr rpcd luci-base"

echo "[1/5] Verificando espaço livre em /overlay..."
AVAIL_KB=$(df -k /overlay 2>/dev/null | awk 'NR==2{print $4}')
if [ -n "$AVAIL_KB" ] && [ "$AVAIL_KB" -lt 1024 ]; then
  echo "ERRO: Espaço insuficiente em /overlay (${AVAIL_KB} KiB livres, mínimo recomendado 1024 KiB)." >&2
  exit 1
fi

echo "[2/5] Instalando dependências ($DEPS)..."
if command -v apk >/dev/null 2>&1; then
  apk update >/dev/null
  apk add $DEPS >/dev/null
elif command -v opkg >/dev/null 2>&1; then
  opkg update >/dev/null
  opkg install $DEPS >/dev/null
else
  echo "AVISO: Nem apk nem opkg encontrados; prosseguindo sem instalar dependências." >&2
fi

echo "[3/5] Copiando arquivos do WG Oak (luci-app-wg-oak)..."
mkdir -p /usr/share/rpcd/ucode /usr/share/rpcd/acl.d /usr/share/luci/menu.d /www/luci-static/resources/view/wg-oak /etc/config
cp -f "$FILES_DIR/usr/share/rpcd/ucode/luci.wg_oak" /usr/share/rpcd/ucode/luci.wg_oak
cp -f "$FILES_DIR/usr/share/rpcd/acl.d/luci-app-wg-oak.json" /usr/share/rpcd/acl.d/luci-app-wg-oak.json
cp -f "$FILES_DIR/usr/share/luci/menu.d/luci-app-wg-oak.json" /usr/share/luci/menu.d/luci-app-wg-oak.json
cp -f "$FILES_DIR/www/luci-static/resources/view/wg-oak/index.js" /www/luci-static/resources/view/wg-oak/index.js
chmod 0644 /usr/share/rpcd/ucode/luci.wg_oak /usr/share/rpcd/acl.d/luci-app-wg-oak.json /usr/share/luci/menu.d/luci-app-wg-oak.json /www/luci-static/resources/view/wg-oak/index.js

if [ ! -f /etc/config/wg-oak ] && [ -f "$FILES_DIR/etc/config/wg-oak" ]; then
  cp -f "$FILES_DIR/etc/config/wg-oak" /etc/config/wg-oak
  chmod 0644 /etc/config/wg-oak
fi

echo "[4/5] Registrando persistência em /etc/sysupgrade.conf..."
for p in \
  /usr/share/rpcd/ucode/luci.wg_oak \
  /usr/share/rpcd/acl.d/luci-app-wg-oak.json \
  /usr/share/luci/menu.d/luci-app-wg-oak.json \
  /www/luci-static/resources/view/wg-oak/index.js \
  /etc/config/wg-oak; do
  grep -qxF "$p" /etc/sysupgrade.conf || echo "$p" >> /etc/sysupgrade.conf
done

echo "[5/5] Limpando cache e reiniciando rpcd/uhttpd..."
rm -rf /tmp/luci-indexcache* /tmp/luci-modulecache/
/etc/init.d/rpcd restart
/etc/init.d/uhttpd restart

echo "WG Oak (luci-app-wg-oak) instalado com sucesso! Acesse: Serviços -> WG Oak"
