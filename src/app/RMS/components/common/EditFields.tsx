import React from 'react';
import { Checkbox } from '../ui/checkbox';
import Select from 'react-select';
import SelectionFields from '../common/SelectionFields';
import { RiDeleteBin6Line } from 'react-icons/ri';

interface FieldType {
  label: string;
  value: string;
}

// interface JobItem {
//   label: string;
//   name: string;
//   type: any;
//   isChecked: boolean;
//   mandator: boolean;
//   value?: any;
//   options?: any[];
// }

interface Props {
  index: number;
  item: any;
  fieldTypeData: FieldType[];
  handleCheckedChange: (value: any, index: number, name: string) => void;
  handleChange: (e: React.ChangeEvent<HTMLInputElement>, index: number) => void;
  handleSelectChange: (
    fieldName: string,
    selectedOption: any,
    index: number
  ) => void;
  handleRemove: (index: number) => void;
  handleTextKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
}

const EditFields: React.FC<Props> = ({
  index,
  item,
  fieldTypeData,
  handleCheckedChange,
  handleChange,
  handleSelectChange,
  handleRemove,
  handleTextKeyDown
}) => {
  const type = fieldTypeData.find((i) => i.value === item.type);

  return (
    <div className='flex items-center justify-around w-full gap-12 p-4'>
      <p>{index + 1}.</p>

      <Checkbox
        checked={item?.isChecked}
        name='isChecked'
        onCheckedChange={(e) => handleCheckedChange(e, index, 'isChecked')}
        className='flex items-center justify-center w-6 h-6 border-2 border-black'
      />

      <div className='flex flex-col gap-2'>
        <label className='text-base font-medium'>Field Name</label>
        <input data-ui="field"
          type='text'
          name='label'
          value={item.label}
          onChange={(e) => handleChange(e, index)}
          onKeyDown={handleTextKeyDown}
          className='outline-none w-full text-lg border border-[#DDDBDB] rounded-[10px] px-6 py-2.5 min-w-[275px]'
        />
      </div>

      <div className='flex flex-col gap-2'>
        <label className='text-base font-medium'>Field Type</label>
        <Select
          name='type'
          value={type}
          isDisabled={item.label === ''}
          onChange={(option) => handleSelectChange('type', option, index)}
          options={fieldTypeData}
          classNamePrefix='react-select'
          styles={{
            control: (base) => ({
              ...base,
              width: '275px',
              border: '1px solid #DDDBDB',
              borderRadius: '10px',
              padding: '4px 0px',
              boxShadow: 'none',
              ':hover': {
                borderColor: '#DDDBDB'
              }
            })
          }}
        />
      </div>

      <div className='flex flex-col gap-2'>
        <SelectionFields
          label='Values'
          name='value'
          disabled={item.label === ''}
          options={item?.options}
          value={
            item?.type === 'multiSelect' || item?.type === 'select'
              ? item?.options?.find((i: any) => i.value === item.value)
              : item.value
          }
          type={item.type}
          onChange={(e: any) => {
            item.type === 'multiSelect' || item.type === 'select'
              ? handleSelectChange('value', e, index)
              : handleChange(e as any, index);
          }}
        />
      </div>

      <div className='flex flex-col items-center gap-2'>
        <label className='text-base font-medium'>Mandator</label>
        <Checkbox
          checked={item?.mandator}
          name='mandator'
          onCheckedChange={(e) => handleCheckedChange(e, index, 'mandator')}
          className='border-2 border-[#5F65FA] flex items-center justify-center w-6 h-6 text-[#5F65FA]'
        />
      </div>

      <button data-ui="button"
        className='border border-[#DB0404] rounded-lg px-2 py-1.5'
        onClick={() => handleRemove(index)}
      >
        <RiDeleteBin6Line color='#DB0404' />
      </button>
    </div>
  );
};

export default EditFields;
