import { NextPage } from 'next';
import withLayoutMain from '../libs/components/layout/LayoutHome';
import PopularProducts from '../libs/components/homepage/PopularProducts';
import ShopByCategory from '../libs/components/homepage/ShopByCategory';
import Events from '../libs/components/homepage/Events';
import TopProducts from '../libs/components/homepage/TopProducts';
import { Stack } from '@mui/material';
import Advertisement from '../libs/components/homepage/Advertisement';
import SetupEditorial from '../libs/components/homepage/SetupEditorial';
import MobileHomeHighlights from '../libs/components/homepage/MobileHomeHighlights';
import useDeviceDetect from '../libs/hooks/useDeviceDetect';
import { Direction } from '../libs/enums/common.enum';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';

export const getStaticProps = async ({ locale }: any) => ({
	props: {
		...(await serverSideTranslations(locale, ['common'])),
	},
});

const Home: NextPage = () => {
	const mobile = useDeviceDetect() === 'mobile';
	return (
		<Stack className={'home-page store-home'}>
			{mobile && <ShopByCategory />}
			<PopularProducts />
			{!mobile && <SetupEditorial />}
			<TopProducts />
			{mobile ? (
				<TopProducts
					newArrivals
					initialInput={{ page: 1, limit: 4, sort: 'createdAt', direction: Direction.DESC, search: {} }}
				/>
			) : (
				<ShopByCategory />
			)}
			{!mobile && <Advertisement />}
			<Events />
			{mobile && <MobileHomeHighlights />}
		</Stack>
	);
};

export default withLayoutMain(Home);
