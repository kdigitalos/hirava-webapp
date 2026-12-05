import React, { useState } from 'react'
import { Dialog, DialogContent, DialogTitle } from '../ui/dialog';
import SelectionFields from '../common/SelectionFields';
import { addQuestionData } from '@/constants/SelectionData';

interface AddQuestionModalProps {
    isAddQuestion: boolean;
    setIsAddQuestion: React.Dispatch<React.SetStateAction<boolean>>;
    questions: any[];
    setQuestions: React.Dispatch<React.SetStateAction<any[]>>;
}

function AddQuestionModal({ isAddQuestion, setIsAddQuestion, questions, setQuestions }: AddQuestionModalProps) {

    const [formData, setFormData] = useState<{ [key: string]: any }>({});
    const [error, setError] = useState<string>();
    console.log("🚀 ~ AddQuestionModal ~ formData:", formData)

    const handleChange = (name: string, value: any) => {
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
        setError(''); // Clear error when user starts typing
    };

    const handleSubmit = () => {
        if (!formData.question || formData.question.trim() === '') {
            setError('Question is required');
            return;

        }
        setIsAddQuestion(false)
        setQuestions([...questions, formData]);
        setFormData({})
    }

    return (
        <Dialog open={isAddQuestion} onOpenChange={setIsAddQuestion}>
            <DialogContent className='overflow-y-auto bg-white max-h-[80vh] max-w-[50vw] rounded-[20px] scrollbar-hide p-6'>
                <DialogTitle className='border-b border-b-[#C8C4C4] pb-4'>Add Question</DialogTitle>

                {addQuestionData?.map((field) => {
                    return (
                        <SelectionFields
                            key={field.name}
                            label={field.label}
                            name={field.name}
                            type={field.type}
                            required={true}
                            value={formData[field.name]}
                            error={error}
                            onChange={(e: any) => {
                                const value = e.target.value

                                handleChange(field.name, value);
                            }}
                        />
                    )
                })}

                <div className='flex justify-center p-2'>
                    <button data-ui="button" data-variant="primary" className='w-max text-white text-lg bg-[#4F46E5] px-8 py-2 rounded-lg' onClick={handleSubmit}>
                        Add
                    </button>
                </div>

            </DialogContent>
        </Dialog>
    )
}

export default AddQuestionModal