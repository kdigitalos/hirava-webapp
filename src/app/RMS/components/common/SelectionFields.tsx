import React, { useState } from 'react';
import Select from 'react-select';
import { CalendarIcon, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { CreateJob } from '@/constants/SelectionData';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { IoMdCheckmark } from 'react-icons/io';
import { AiOutlineClockCircle } from 'react-icons/ai';

const SelectionFields: React.FC<CreateJob> = ({
  label,
  name,
  type = 'text',
  placeholder = '',
  value = '',
  required = false,
  mandator = false,
  isChecked = false,
  isBorderBottom = false,
  error,
  disabled = false,
  accept,
  onChange,
  options = []
}) => {
  // const [date, setDate] = React.useState<Date>();
  const [boxChecked, setBoxChecked] = useState<boolean>(false);

  const handleNumberKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!/^\d$/.test(e.key) && e.key !== 'Backspace') {
      e.preventDefault();
    }
  };

  const handleTextKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!/^[a-zA-Z\s]*$/.test(e.key) && e.key !== 'Backspace') {
      e.preventDefault();
    }
  };
  const handleAnyKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!/^[a-zA-Z\s]*$/.test(e.key) && !/^\d$/.test(e.key) && e.key !== 'Backspace') {
      e.preventDefault();
    }
  };
  const handleAny = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const allowedKeys = /^[a-zA-Z0-9@._\-\s]$/;

    if (!allowedKeys.test(e.key) && e.key !== 'Backspace') {
      e.preventDefault();
    }
  };

  const handleChecked = () => {
    setBoxChecked(!boxChecked);
  };

  const showLabel = (
    <label
      className={`flex text-base font-medium  ${name === 'hidden' || name === 'checked' ? 'invisible' : ''
        }`}
    >
      {label ? label : 'hidden'}
      {required && <span className='pl-1 mt-0.5 text-red-500'>*</span>}

    </label>
  );

  return (
    <div
      className={`rms-field flex flex-col ${isChecked ? 'items-center w-max' : 'w-full'
        }  gap-2 ${isBorderBottom ? 'py-0.5' : 'py-1'} `}
    >
      {showLabel}
      {type === 'select' ? (
        <Select
          instanceId={`sel-${name}`}
          name={name}
          value={value}
          onChange={onChange}
          options={options}
          isDisabled={disabled}
          placeholder={placeholder}
          classNamePrefix='react-select'
          styles={{
            control: (base) => ({
              ...base,
              border: isBorderBottom ? 'none' : '1px solid #DDDBDB',
              borderBottom: isBorderBottom ? '1px solid #DDDBDB' : '',
              borderRadius: isBorderBottom ? 'none' : '10px',
              padding: '4px 0px',
              minWidth: '0',
              boxShadow: 'none',
              ':hover': {
                borderColor: '#DDDBDB'
              }
            })
          }}
        />
      ) : type === 'multiSelect' ? (
        <Select
          instanceId={`sel-${name}`}
          name={name}
          options={options}
          value={value}
          onChange={onChange}
          isMulti={true}
          placeholder={placeholder}
          className='react-select-container'
          classNamePrefix='react-select'
          styles={{
            control: (base) => ({
              ...base,
              border: isBorderBottom ? 'none' : '1px solid #DDDBDB',
              borderBottom: isBorderBottom ? '1px solid #DDDBDB' : '',
              borderRadius: '10px',
              padding: '4px 0px',
              boxShadow: 'none',
              minWidth: '0',
              ':hover': {
                borderColor: '#DDDBDB'
              }
            }),
            multiValue: (base) => ({
              ...base,
              backgroundColor: '#E0E7FF',
              borderRadius: '8px',
              padding: '2px 4px',
              gap: '3px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }),
            multiValueLabel: (base) => ({
              ...base,
              color: '#4F46E5'
            }),
            multiValueRemove: (base) => ({
              ...base,
              color: '#4F46E5',
              marginTop: '2px',
              ':hover': {
                backgroundColor: 'none'
              }
            })
          }}
        />
      ) : type === 'date' ? (
        <div className='w-full'>
          <div
            className={`w-full flex justify-between items-center text-sm cursor-pointer min-w-0
        ${isBorderBottom
                ? 'border-b border-b-[#DDDBDB] px-2 py-1'
                : 'border border-[#DDDBDB] rounded-[10px] px-6 py-2.5 min-h-[50px]'
              }`}
          >
            {name === 'availableTimeP' ||
              name === 'availableTime' ||
              name === 'time' ||
              name === 'interviewTime' ? (
              <DatePicker
                selected={value}
                // selected={date}
                // onChange={(date: any) => setDate(date)}
                onChange={(date: any) => onChange(date)}
                showTimeSelect
                showTimeSelectOnly
                timeIntervals={15}
                timeCaption='Time'
                dateFormat='h:mm aa'
                placeholderText={placeholder || 'Select time'}
                className='w-full bg-transparent outline-none'
                popperPlacement='bottom-start'
              />
            ) : (
              <DatePicker
                selected={value}
                // selected={date}
                // onChange={(date: any) => setDate(date)}
                onChange={(date: any) => onChange(date)}
                dateFormat='dd-MM-yyyy'
                placeholderText={placeholder}
                className='w-full bg-transparent outline-none'
                popperPlacement='bottom-start'
                showYearDropdown
                scrollableYearDropdown
                yearDropdownItemNumber={100}
                // Start of today, so today's date can still be typed (a time-of-day minimum rejected it on blur).
                minDate={name?.includes('interview') ? new Date(new Date().setHours(0, 0, 0, 0)) : undefined}
                showMonthDropdown
                scrollableMonthYearDropdown
                renderCustomHeader={({
                  date,
                  changeYear,
                  changeMonth,
                  decreaseMonth,
                  increaseMonth,
                  prevMonthButtonDisabled,
                  nextMonthButtonDisabled
                }) => (
                  <div className="flex items-center justify-between px-2 py-1 bg-white rounded-t-lg">
                    <button data-ui="button"
                      onClick={decreaseMonth}
                      disabled={prevMonthButtonDisabled}
                      className="p-1 rounded hover:bg-gray-100 disabled:opacity-50"
                      type="button"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <select data-ui="field"
                          value={date.getFullYear()}
                          onChange={({ target: { value } }) => changeYear(Number(value))}
                          className="px-2 py-1 pr-6 border border-gray-300 rounded appearance-none focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          {Array.from({ length: 100 }, (_, i) => {
                            const year = new Date().getFullYear() - i;
                            return (
                              <option key={year} value={year}>
                                {year}
                              </option>
                            );
                          })}
                        </select>
                        <ChevronDown className="absolute text-gray-400 -translate-y-1/2 pointer-events-none right-2 top-1/2" size={16} />
                      </div>
                      <div className="relative">
                        <select data-ui="field"
                          value={date.getMonth()}
                          onChange={({ target: { value } }) => changeMonth(Number(value))}
                          className="px-2 py-1 pr-6 border border-gray-300 rounded appearance-none focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          {Array.from({ length: 12 }, (_, i) => (
                            <option key={i} value={i}>
                              {new Date(0, i).toLocaleString('default', { month: 'long' })}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="absolute text-gray-400 -translate-y-1/2 pointer-events-none right-2 top-1/2" size={16} />
                      </div>
                    </div>
                    <button data-ui="button"
                      onClick={increaseMonth}
                      disabled={nextMonthButtonDisabled}
                      className="p-1 rounded hover:bg-gray-100 disabled:opacity-50"
                      type="button"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                )}
              />
            )}
            {(name === 'availableTimeP' ||
              name === 'availableTime' ||
              name === 'time' ||
              name === 'interviewTime') ? (
              <AiOutlineClockCircle
                className='ml-2 text-gray-400'
                size={20}
              />
            ) : (
              <CalendarIcon className='ml-2 text-gray-400' />
            )}
          </div>
        </div>
      ) : type === 'file' ? (
        <label
          htmlFor={name}
          className={`border rounded-[10px] outline-none text-sm min-h-[50px] cursor-pointer flex items-center justify-between ${isBorderBottom
            ? 'border-[#4F46E5] text-[#4F46E5] w-max px-12 py-2.5'
            : 'border-[#DDDBDB] w-full min-w-0 px-6 py-2.5'
            }`}
        >
          <span className='truncate max-w-[250px]'>
            {typeof value === 'string' && value ? value : (value?.name || placeholder || (isBorderBottom && 'Upload') || 'Choose a file')}
          </span>
          <input data-ui="field"
            id={name}
            name={name}
            type='file'
            className='hidden'
            accept={accept || '.pdf,.doc,.docx,.jpg,.jpeg,.png,.txt'}
            onChange={onChange}
            disabled={disabled}
          />
        </label>
      ) : type === 'checkbox' ? (
        <div
          className={`w-max cursor-pointer rounded-sm p-0.5 ${boxChecked ? 'text-white' : ''
            } ${mandator
              ? 'border-2 border-[#5F65FA] text-[#5F65FA]'
              : 'border-2 border-black'
            }`}
          onClick={handleChecked}
        >
          <IoMdCheckmark size={18} />
        </div>
      ) : (
        <input data-ui="field"
          type={type}
          name={name}
          value={value as string}
          onChange={onChange}
          onKeyDown={type === "email" ? handleAny :
            name === 'open' ||
              name === 'hidden' ||
              name === 'experience' ||
              name === 'openings' ||
              name === 'mobile' ||
              name === 'noticePeriod' ||
              name === 'mobileP' ||
              name === 'noticePeriodP'
              ? handleNumberKeyDown
              : name?.toLowerCase().includes("name") ? handleTextKeyDown : handleAnyKeyDown
          }
          placeholder={placeholder}
          disabled={disabled}
          className={`outline-none w-full min-w-0 text-sm ${isBorderBottom
            ? 'border-b border-b-[#DDDBDB] px-2 py-1'
            : 'border border-[#DDDBDB] rounded-[10px] px-6 py-2.5'
            }`}
        />
      )}
      {error && <span className='pl-1 -mt-1.5 text-sm text-red-500'>{error}</span>}
    </div>
  );
};

export default SelectionFields;
