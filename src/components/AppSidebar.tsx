import {
  Package,
  LayoutDashboard,
  Landmark,
  ArrowLeftRight,
  Settings,
  ClipboardList,
  BarChart3,
  Wallet,
  TrendingUp,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
} from "@/components/ui/sidebar";

const menuItems = [
  { title: "Importações", url: "/", icon: Package },
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Desembaraço", url: "/desembaraco", icon: Landmark },
  { title: "Câmbio (PTAX)", url: "/cambio", icon: ArrowLeftRight },
  { title: "Cadastros e Regras", url: "/cadastros", icon: Settings },
  { title: "Prévia Pagamentos", url: "/previa", icon: ClipboardList },
  { title: "Eventos Financeiros", url: "/eventos", icon: BarChart3 },
  { title: "Recebíveis", url: "/recebiveis", icon: Wallet },
  { title: "Fluxo CFO", url: "/fluxo-cfo", icon: TrendingUp },
];

export function AppSidebar() {
  return (
    <Sidebar>
      <SidebarHeader className="p-4 border-b border-sidebar-border">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-sidebar-primary flex items-center justify-center">
            <Package className="w-4 h-4 text-sidebar-primary-foreground" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-sidebar-foreground">Fluxo de Caixa</h1>
            <p className="text-xs text-sidebar-foreground/60">Importações</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end={item.url === "/"}
                      className="hover:bg-sidebar-accent"
                      activeClassName="bg-sidebar-accent text-sidebar-primary font-medium"
                    >
                      <item.icon className="mr-2 h-4 w-4" />
                      <span>{item.title}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
