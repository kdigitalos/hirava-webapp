import React, { useState } from 'react'
import { Dialog, DialogContent, DialogTitle } from './ui/dialog';
import { previewFormDetails } from '@/constants/SelectionData';
import SelectionFields from './common/SelectionFields';
import { X } from 'lucide-react';

interface PreviewModalProps {
    isPreview: boolean;
    setIsPreview: React.Dispatch<React.SetStateAction<boolean>>;
    candidateData: any;
    handelOnSubmit: () => void;
    questions: any;
    isLoading: boolean;
}

function PreviewModal({ isPreview, setIsPreview, candidateData, handelOnSubmit, questions, isLoading = false }: PreviewModalProps) {

    const [formData, setFormData] = useState<{ [key: string]: any }>({});

    const handleChange = (name: string, value: any) => {
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleSubmit = () => {
        setIsPreview(false)
    }

    return (
        <Dialog open={isPreview} onOpenChange={setIsPreview}>
            <DialogContent className="bg-white max-h-[80vh] max-w-[30vw] rounded-[20px] p-0 flex flex-col">
                {/* Close Button */}
                <button data-ui="button"
                    className="absolute z-20 text-gray-500 top-4 right-4 hover:text-gray-700"
                    onClick={() => setIsPreview(false)}
                >
                    <X className="w-5 h-5" />
                </button>
                {/* Fixed Header */}
                <div data-ui="surface" className="sticky top-0 z-10 p-6 bg-white border-b rounded-[20px]">
                    <DialogTitle>Preview of Candidate Form</DialogTitle>
                </div>

                {/* Scrollable Body */}
                <div className="flex-1 px-6 py-4 space-y-4 overflow-y-auto scrollbar-hide">
                    {candidateData?.filter((field: { isChecked: boolean }) => field.isChecked)?.map((field: any) => (
                        <SelectionFields
                            key={field?.name}
                            label={field?.label}
                            name={field?.name}
                            type={field?.type}
                            value={formData?.[field?.name]}
                            placeholder={field?.placeholder}
                            required={field?.mandator}
                            isBorderBottom={true}
                            options={field?.options}
                            onChange={(e: any) => {
                                const value =
                                    field?.type === 'select' || field?.type === 'date'
                                        ? e
                                        : field?.type === 'file'
                                            ? e?.target?.files[0]
                                            : e?.target?.value;

                                handleChange(field?.name, value);
                            }}
                        />
                    ))}
                    {questions?.length > 0 && <div className='mt-8'>
                        <div className='flex flex-wrap items-center justify-between gap-5 mb-6'>
                            <h2 data-ui="section-title" className='text-xl font-medium'>Questions :</h2>
                        </div>
                        <div >
                            {questions?.map((question: any, index: number) => (
                                <div key={index} className='p-2 mb-2 border rounded-lg'>
                                    <div className='flex items-center justify-between'>
                                        <h3 className='text-lg font-semibold'>{index + 1}. {question.question}</h3>
                                    </div>
                                    <p className='text-sm text-gray-600'>{question.answer}</p>
                                </div>
                            ))}
                        </div>
                    </div>}
                </div>

                {/* Fixed Footer */}
                <div data-ui="surface" className="sticky z-10 flex justify-center p-4 bg-white border-t rounded-3xl">
                    <button data-ui="button" data-variant="primary"
                        className="w-max text-white text-lg bg-[#4F46E5] px-12 py-3 rounded-lg"
                        disabled={isLoading}
                        onClick={handelOnSubmit}
                    >
                        Submit
                    </button>
                </div>
            </DialogContent>
        </Dialog>


    )
}

export default PreviewModal