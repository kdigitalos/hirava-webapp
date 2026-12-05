import React from 'react';
import { Button } from '@/components/ui/button';
import { ChevronDown } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface FilterDropdownProps {
  label: string;
  className?: string;
  options?: { label: string; value: string }[];
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

const FilterDropdown: React.FC<FilterDropdownProps> = ({ 
  label, 
  className,
  options = [],
  defaultValue,
  onValueChange
}) => {
  return (
    <div className={className}>
      {options?.length > 0 ? (
        <Select defaultValue={defaultValue} onValueChange={onValueChange}>
          <SelectTrigger className="w-full bg-white border border-gray-200 rounded-md">
            <SelectValue placeholder={label} />
          </SelectTrigger>
          <SelectContent className="bg-white">
            {options?.map((option) => (
              <SelectItem
                key={option?.value}
                value={option?.value}
                className="cursor-pointer hover:bg-blue-50"
              >
                {option?.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <Button variant="outline" className={`flex items-center justify-between bg-white border border-gray-200 rounded-md w-full`}>
          {label}
          <ChevronDown className="ml-2 h-4 w-4" />
        </Button>
      )}
    </div>
  );
};

export default FilterDropdown;
