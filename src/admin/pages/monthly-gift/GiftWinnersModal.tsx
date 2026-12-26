import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Empty, Modal, Result, Table, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { monthlyGiftApi, type GiftWinner, type MonthlyGift } from '@/api/monthlyGift.api';

interface GiftWinnersModalProps {
  gift: MonthlyGift | null;
  onClose: () => void;
}

/** Who completed the month, and who already has the gift in hand. */
export const GiftWinnersModal = ({ gift, onClose }: GiftWinnersModalProps) => {
  const queryClient = useQueryClient();
  const month = gift?.month ?? '';
  const winners = useQuery({
    queryKey: ['monthly-gifts', 'winners', month],
    queryFn: () => monthlyGiftApi.winners(month),
    enabled: Boolean(month),
  });
  const setGiven = useMutation({
    mutationFn: (v: { id: number; given: boolean }) => monthlyGiftApi.setGiven(v.id, v.given),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['monthly-gifts'] }),
    onError: (e: { message?: string }) => message.error(e.message ?? 'Could not save'),
  });

  const columns: ColumnsType<GiftWinner> = [
    {
      title: 'Member',
      render: (_, w) => (
        <div className="coupon-cell">
          <strong>{w.name}</strong>
          <span className="coupon-muted">{w.mobile}</span>
        </div>
      ),
    },
    { title: 'Branch', dataIndex: 'branch', render: (b: string | null) => b ?? '—' },
    { title: 'Gift', dataIndex: 'title' },
    {
      title: 'Given',
      width: 190,
      render: (_, w) => {
        const loading = setGiven.isPending && setGiven.variables?.id === w.id;
        return w.given_at ? (
          <>
            {dayjs(w.given_at).format('D MMM YYYY')}
            <Button
              type="link"
              loading={loading}
              onClick={() => setGiven.mutate({ id: w.id, given: false })}
            >
              Undo
            </Button>
          </>
        ) : (
          <Button
            type="primary"
            loading={loading}
            onClick={() => setGiven.mutate({ id: w.id, given: true })}
          >
            Mark as given
          </Button>
        );
      },
    },
  ];

  return (
    <Modal
      open={Boolean(gift)}
      title={gift ? `Winners of ${dayjs(`${gift.month}-01`).format('MMMM YYYY')}` : ''}
      footer={null}
      centered
      width={760}
      onCancel={onClose}
    >
      {winners.isError ? (
        <Result
          status="warning"
          title="Could not load the winners"
          extra={<Button onClick={() => void winners.refetch()}>Try again</Button>}
        />
      ) : (
        <Table<GiftWinner>
          rowKey="id"
          loading={winners.isLoading}
          columns={columns}
          dataSource={winners.data}
          pagination={{ pageSize: 10, hideOnSinglePage: true }}
          scroll={{ x: 640 }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="Nobody has completed this month yet"
              />
            ),
          }}
        />
      )}
    </Modal>
  );
};
