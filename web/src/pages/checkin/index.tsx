import type { ComponentType } from 'react';
import { CheckinScreen } from '../../features/checkin/CheckinScreen';
import type { PageProps } from '../../services/routes';

const CheckinPage: ComponentType<PageProps> = () => <CheckinScreen />;
export default CheckinPage;
