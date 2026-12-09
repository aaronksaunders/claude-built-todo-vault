import { useInfiniteQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { listTodos, PAGE_SIZE, type TodoFilters } from '../lib/api';
import { STATUS_LABELS, type Status } from '../lib/types';
import { TodoCard } from './TodoCard';
import { Chips, Empty, ErrorView, Input, Loading } from './ui';

export function TodoList({ all = false, extra = {}, header }: { all?: boolean; extra?: TodoFilters; header?: React.ReactNode }) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<Status | 'ALL'>('ALL');
  const [sort, setSort] = useState<'updated_at' | 'due_date'>('updated_at');
  const filters = { search, status, sort, ...extra };
  const q = useInfiniteQuery({
    queryKey: ['todos', all, filters],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => listTodos({ ...filters, page: pageParam }, all),
    getNextPageParam: (last, pages) => (last.length === PAGE_SIZE ? pages.length : undefined),
  });
  const items = q.data?.pages.flat() ?? [];
  return (
    <FlatList
      data={items}
      keyExtractor={(t) => t.id}
      renderItem={({ item }) => <TodoCard todo={item} showOwner={all} />}
      contentContainerStyle={{ padding: 16, flexGrow: 1 }}
      refreshing={q.isRefetching && !q.isFetchingNextPage}
      onRefresh={() => q.refetch()}
      onEndReached={() => q.hasNextPage && !q.isFetchingNextPage && q.fetchNextPage()}
      onEndReachedThreshold={0.4}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View>
          {header}
          <Input placeholder="Search todos…" value={search} onChangeText={setSearch} />
          <Chips options={['ALL', 'OPEN', 'IN_PROGRESS', 'DONE'] as (Status | 'ALL')[]} value={status} onChange={setStatus} labels={{ ALL: 'All', ...STATUS_LABELS }} />
          <Chips options={['updated_at', 'due_date'] as const} value={sort} onChange={setSort} labels={{ updated_at: 'Recently updated', due_date: 'Due date' }} />
        </View>
      }
      ListEmptyComponent={q.isLoading ? <Loading /> : q.isError ? <ErrorView message={(q.error as Error).message} onRetry={() => q.refetch()} /> : <Empty text="No todos match. Tap Create to add one." />}
      ListFooterComponent={q.isFetchingNextPage ? <Loading /> : undefined}
    />
  );
}
