import { useMediaQuery } from '@mui/material';

export const mobileQuery = '(max-width: 800px)';

const useDeviceDetect = () => (useMediaQuery(mobileQuery) ? 'mobile' : 'desktop');

export default useDeviceDetect;
