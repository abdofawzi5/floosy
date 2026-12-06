import { ReportView } from '../../features/report/ReportView';
import type { PageProps } from '../../services/routes';

export default function ReportPage({ params }: PageProps) {
  return <ReportView params={params} />;
}
