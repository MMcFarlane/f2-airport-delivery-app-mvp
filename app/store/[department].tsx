import { useLocalSearchParams } from 'expo-router';

import { StoreScreen } from '@/src/components/store/StoreScreen';
import { isStoreDepartment } from '@/src/domain';

export default function StoreRoute() {
  const params = useLocalSearchParams<{ department: string; q?: string }>();
  const raw = Array.isArray(params.department) ? params.department[0] : params.department;
  const query = Array.isArray(params.q) ? params.q[0] : params.q;
  const department = raw && isStoreDepartment(raw) ? raw : 'all';
  return <StoreScreen key={`${department}:${query ?? ''}`} department={department} initialQuery={query ?? ''} />;
}
