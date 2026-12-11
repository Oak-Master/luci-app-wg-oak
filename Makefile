include $(TOPDIR)/rules.mk

PKG_NAME:=luci-app-wg-oak
PKG_VERSION:=1.0.0
PKG_RELEASE:=1

LUCI_TITLE:=WG Oak (OpenWrt Access Keeper) - WireGuard Web UI
LUCI_DESCRIPTION:=Modern card-based WireGuard management UI native to OpenWrt LuCI
LUCI_DEPENDS:=+luci-base +rpcd +kmod-wireguard +wireguard-tools +luci-lib-uqr +ucode
LUCI_PKGARCH:=all

define Package/$(PKG_NAME)/conffiles
/etc/config/wg-oak
endef

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature
