import ListingDetail from '@app/shared/ListingDetail';
import { config } from '../../../config';
export default function Page({ params }: { params: { id: string } }) { return <ListingDetail id={params.id} config={config} />; }
