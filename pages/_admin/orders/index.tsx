import React from 'react';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import ManagedOrders from '../../../libs/components/order/ManagedOrders';
import withAdminLayout from '../../../libs/components/layout/LayoutAdmin';

export const getStaticProps = async ({ locale }: any) => ({
	props: { ...(await serverSideTranslations(locale, ['common'])) },
});

const AdminOrders = () => <ManagedOrders admin />;

export default withAdminLayout(AdminOrders);
