import { Popover, Tag } from 'antd';

/** First branch inline; the rest behind a "+N more" popover. */
export const BranchCell = ({ names }: { names?: string[] }) => {
  if (!names?.length) return <>—</>;
  const [first, ...rest] = names;

  return (
    <div>
      <div>{first}</div>
      {rest.length > 0 && (
        <Popover
          title={`${names.length} branches`}
          trigger={['hover', 'click']}
          content={
            <ul style={{ margin: 0, paddingLeft: 18, maxHeight: 260, overflowY: 'auto' }}>
              {names.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          }
        >
          <Tag tabIndex={0} style={{ cursor: 'pointer', marginTop: 4 }}>
            +{rest.length} more
          </Tag>
        </Popover>
      )}
    </div>
  );
};
