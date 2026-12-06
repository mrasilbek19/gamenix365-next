import React from 'react';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import SupportManagement from '../../../libs/components/admin/cs/SupportManagement';
import withAdminLayout from '../../../libs/components/layout/LayoutAdmin';

export const getStaticProps = async ({ locale }: any) => ({
	props: { ...(await serverSideTranslations(locale, ['common'])) },
});

const AdminSupport = () => <SupportManagement kind="NOTICE" heading="Notice Management" />;

export default withAdminLayout(AdminSupport);
