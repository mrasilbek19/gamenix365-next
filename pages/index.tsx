import { NextPage } from 'next';
import withLayoutMain from '../libs/components/layout/LayoutHome';
import PopularProducts from '../libs/components/homepage/PopularProducts';
import ShopByCategory from '../libs/components/homepage/ShopByCategory';
import Events from '../libs/components/homepage/Events';
import TopProducts from '../libs/components/homepage/TopProducts';
import { Stack } from '@mui/material';
import Advertisement from '../libs/components/homepage/Advertisement';
import SetupEditorial from '../libs/components/homepage/SetupEditorial';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';

export const getStaticProps = async ({ locale }: any) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const Home: NextPage = () => {
	return (
		<Stack className={'home-page store-home'}>
			<PopularProducts />
			<SetupEditorial />
			<TopProducts />
			<ShopByCategory />
			<Advertisement />
			<Events />
		</Stack>
	);
};

export default withLayoutMain(Home);
