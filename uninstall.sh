#!/bin/sh
set -e

rm -f /usr/share/rpcd/ucode/luci.wg_oak \
      /usr/share/rpcd/acl.d/luci-app-wg-oak.json \
      /usr/share/luci/menu.d/luci-app-wg-oak.json
rm -rf /www/luci-static/resources/view/wg-oak

for p in \
  /usr/share/rpcd/ucode/luci.wg_oak \
  /usr/share/rpcd/acl.d/luci-app-wg-oak.json \
  /usr/share/luci/menu.d/luci-app-wg-oak.json \
  /www/luci-static/resources/view/wg-oak/index.js \
  /etc/config/wg-oak; do
  sed -i "\|^$p\$|d" /etc/sysupgrade.conf
done

rm -rf /tmp/luci-indexcache* /tmp/luci-modulecache/
/etc/init.d/rpcd restart
/etc/init.d/uhttpd restart

echo "WG Oak (luci-app-wg-oak) removido."
