import { Navigate, Route, Routes } from "react-router-dom";
import { Role } from "@watergo/contracts";
import { useAuth } from "@/lib/auth-context";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { DashboardLayout } from "@/components/DashboardLayout";
import LoginPage from "@/pages/LoginPage";
import RegisterPage from "@/pages/RegisterPage";
import PerfilPage from "@/pages/PerfilPage";

import ClienteDashboardPage from "@/pages/cliente/ClienteDashboardPage";
import NovoPedidoPage from "@/pages/cliente/NovoPedidoPage";
import PedidosPage from "@/pages/cliente/PedidosPage";
import PedidoDetalhePage from "@/pages/cliente/PedidoDetalhePage";
import AvaliacoesPage from "@/pages/cliente/AvaliacoesPage";

import FornecedorDashboardPage from "@/pages/fornecedor/FornecedorDashboardPage";
import PedidosDisponiveisPage from "@/pages/fornecedor/PedidosDisponiveisPage";
import CotacoesPage from "@/pages/fornecedor/CotacoesPage";
import PedidosAceitosPage from "@/pages/fornecedor/PedidosAceitosPage";
import MotoristasPage from "@/pages/fornecedor/MotoristasPage";
import CaminhoesPage from "@/pages/fornecedor/CaminhoesPage";
import EntregasPage from "@/pages/fornecedor/EntregasPage";
import FinanceiroPage from "@/pages/fornecedor/FinanceiroPage";

import AdminDashboardPage from "@/pages/admin/AdminDashboardPage";
import UsuariosPage from "@/pages/admin/UsuariosPage";
import ClientesAdminPage from "@/pages/admin/ClientesAdminPage";
import FornecedoresPage from "@/pages/admin/FornecedoresPage";
import MotoristasAdminPage from "@/pages/admin/MotoristasAdminPage";
import CaminhoesAdminPage from "@/pages/admin/CaminhoesAdminPage";
import PedidosAdminPage from "@/pages/admin/PedidosAdminPage";
import EntregasAdminPage from "@/pages/admin/EntregasAdminPage";
import CentralOperacoesPage from "@/pages/admin/CentralOperacoesPage";
import FinanceiroAdminPage from "@/pages/admin/FinanceiroAdminPage";
import AvaliacoesAdminPage from "@/pages/admin/AvaliacoesAdminPage";
import LogsPage from "@/pages/admin/LogsPage";

const clienteNav = [
  { to: "/cliente", label: "Dashboard" },
  { to: "/cliente/novo-pedido", label: "Nova solicitação" },
  { to: "/cliente/pedidos", label: "Pedidos" },
  { to: "/cliente/historico", label: "Histórico" },
  { to: "/cliente/avaliacoes", label: "Avaliações" },
  { to: "/cliente/perfil", label: "Perfil" },
];

const fornecedorNav = [
  { to: "/fornecedor", label: "Dashboard" },
  { to: "/fornecedor/pedidos-disponiveis", label: "Pedidos disponíveis" },
  { to: "/fornecedor/cotacoes", label: "Cotações" },
  { to: "/fornecedor/pedidos-aceitos", label: "Pedidos aceitos" },
  { to: "/fornecedor/entregas", label: "Entregas" },
  { to: "/fornecedor/motoristas", label: "Motoristas" },
  { to: "/fornecedor/caminhoes", label: "Caminhões" },
  { to: "/fornecedor/financeiro", label: "Financeiro" },
  { to: "/fornecedor/perfil", label: "Perfil" },
];

const adminNav = [
  { to: "/admin", label: "Dashboard" },
  { to: "/admin/usuarios", label: "Usuários" },
  { to: "/admin/clientes", label: "Clientes" },
  { to: "/admin/fornecedores", label: "Fornecedores" },
  { to: "/admin/motoristas", label: "Motoristas" },
  { to: "/admin/caminhoes", label: "Caminhões" },
  { to: "/admin/pedidos", label: "Pedidos" },
  { to: "/admin/entregas", label: "Entregas" },
  { to: "/admin/operacoes", label: "Central de Operações" },
  { to: "/admin/financeiro", label: "Financeiro" },
  { to: "/admin/avaliacoes", label: "Avaliações" },
  { to: "/admin/logs", label: "Logs/Auditoria" },
];

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === Role.ADMIN) return <Navigate to="/admin" replace />;
  if (user.role === Role.FORNECEDOR) return <Navigate to="/fornecedor" replace />;
  return <Navigate to="/cliente" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/registrar" element={<RegisterPage />} />

      <Route element={<ProtectedRoute roles={[Role.CLIENTE]} />}>
        <Route element={<DashboardLayout brand="WaterGo" navItems={clienteNav} />}>
          <Route path="/cliente" element={<ClienteDashboardPage />} />
          <Route path="/cliente/novo-pedido" element={<NovoPedidoPage />} />
          <Route path="/cliente/pedidos" element={<PedidosPage />} />
          <Route path="/cliente/historico" element={<PedidosPage historico />} />
          <Route path="/cliente/pedidos/:id" element={<PedidoDetalhePage />} />
          <Route path="/cliente/avaliacoes" element={<AvaliacoesPage />} />
          <Route path="/cliente/perfil" element={<PerfilPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={[Role.FORNECEDOR]} />}>
        <Route element={<DashboardLayout brand="WaterGo Fornecedor" navItems={fornecedorNav} />}>
          <Route path="/fornecedor" element={<FornecedorDashboardPage />} />
          <Route path="/fornecedor/pedidos-disponiveis" element={<PedidosDisponiveisPage />} />
          <Route path="/fornecedor/cotacoes" element={<CotacoesPage />} />
          <Route path="/fornecedor/pedidos-aceitos" element={<PedidosAceitosPage />} />
          <Route path="/fornecedor/entregas" element={<EntregasPage />} />
          <Route path="/fornecedor/motoristas" element={<MotoristasPage />} />
          <Route path="/fornecedor/caminhoes" element={<CaminhoesPage />} />
          <Route path="/fornecedor/financeiro" element={<FinanceiroPage />} />
          <Route path="/fornecedor/perfil" element={<PerfilPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={[Role.ADMIN]} />}>
        <Route element={<DashboardLayout brand="WaterGo Admin" navItems={adminNav} />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/usuarios" element={<UsuariosPage />} />
          <Route path="/admin/clientes" element={<ClientesAdminPage />} />
          <Route path="/admin/fornecedores" element={<FornecedoresPage />} />
          <Route path="/admin/motoristas" element={<MotoristasAdminPage />} />
          <Route path="/admin/caminhoes" element={<CaminhoesAdminPage />} />
          <Route path="/admin/pedidos" element={<PedidosAdminPage />} />
          <Route path="/admin/entregas" element={<EntregasAdminPage />} />
          <Route path="/admin/operacoes" element={<CentralOperacoesPage />} />
          <Route path="/admin/financeiro" element={<FinanceiroAdminPage />} />
          <Route path="/admin/avaliacoes" element={<AvaliacoesAdminPage />} />
          <Route path="/admin/logs" element={<LogsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
