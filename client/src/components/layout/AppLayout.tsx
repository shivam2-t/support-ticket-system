import { Layout, Menu, Typography, Grid } from 'antd';
import {
  PlusOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import type { MenuProps } from 'antd';
import { CurrentUserSelect } from '@/components/common/CurrentUserSelect';
import {
  CurrentUserProvider,
  useCurrentUser,
} from '@/hooks/useCurrentUser';
const { Header, Content, Footer } = Layout;
const { Text } = Typography;
const { useBreakpoint } = Grid;

function AppLayoutContent() {
  const location = useLocation();
  const navigate = useNavigate();
  const screens = useBreakpoint();
  const isMobile = !screens.md;
  const { userId, setUserId } = useCurrentUser();
  const selectedKey = location.pathname.startsWith('/tickets/new')
    ? 'create'
    : location.pathname.startsWith('/tickets/')
      ? 'detail'
      : 'list';

  const menuItems: MenuProps['items'] = [
    {
      key: 'list',
      icon: <UnorderedListOutlined />,
      label: <Link to="/tickets">Tickets</Link>,
    },
    {
      key: 'create',
      icon: <PlusOutlined />,
      label: <Link to="/tickets/new">New Ticket</Link>,
    },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          padding: isMobile ? '0 1rem' : '0 2rem',
        }}
      >
        <Text
          strong
          style={{ color: '#fff', fontSize: isMobile ? '1rem' : '1.125rem' }}
        >
          Support Tickets
        </Text>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            flex: 1,
            justifyContent: 'flex-end',
          }}
        >
          <CurrentUserSelect value={userId} onChange={setUserId} />
          <Menu
            theme="dark"
            mode="horizontal"
            selectedKeys={[selectedKey === 'detail' ? 'list' : selectedKey]}
            items={menuItems}
            style={{
              flex: 1,
              justifyContent: 'flex-end',
              minWidth: 0,
              background: 'transparent',
            }}
            onClick={({ key }) => {
              if (key === 'list') navigate('/tickets');
              if (key === 'create') navigate('/tickets/new');
            }}
          />
        </div>
      </Header>
      <Content style={{ padding: isMobile ? '1rem' : '2rem' }}>        <div style={{ maxWidth: 1200, margin: '0 auto', width: '100%' }}>
          <Outlet />
        </div>
      </Content>
      <Footer style={{ textAlign: 'center' }}>
        Support Ticket Management System
      </Footer>
    </Layout>
  );
}

export function AppLayout() {
  return (
    <CurrentUserProvider>
      <AppLayoutContent />
    </CurrentUserProvider>
  );
}
