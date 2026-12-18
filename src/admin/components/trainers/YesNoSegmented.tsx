import { Segmented } from 'antd';

interface YesNoSegmentedProps {
  value?: boolean;
  onChange?: (value: boolean) => void;
  disabled?: boolean;
}

/** Boolean Yes/No wrapper around Ant Design's rounded Segmented pill toggle. */
export const YesNoSegmented = ({
  value,
  onChange,
  disabled,
}: YesNoSegmentedProps) => {
  const mappedValue =
    value === true ? 'yes' : value === false ? 'no' : undefined;

  return (
    <Segmented
      shape="round"
      className="emp-segmented"
      disabled={disabled}
      value={mappedValue}
      onChange={(next) => onChange?.(next === 'yes')}
      options={[
        { label: 'Yes', value: 'yes' },
        { label: 'No', value: 'no' },
      ]}
    />
  );
};

