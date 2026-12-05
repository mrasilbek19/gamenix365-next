import { OrderDetails } from '../../orders/[orderId]';
import withAdminLayout from '../../../libs/components/layout/LayoutAdmin';

export { getStaticPaths, getStaticProps } from '../../orders/[orderId]';

export default withAdminLayout(() => <OrderDetails admin />);
