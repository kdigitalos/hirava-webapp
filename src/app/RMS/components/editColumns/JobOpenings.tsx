import React, { useState } from 'react'
import { Dialog, DialogContent, DialogTitle } from '../ui/dialog';
import { JobOpeningsEdit } from '@/constants/SelectionData';
import { toast } from 'react-toastify';


interface ModalProps {
    isModel: boolean
    setIsModel: React.Dispatch<React.SetStateAction<boolean>>
    setJobFilterCol: React.Dispatch<React.SetStateAction<object>>
}

const JobOpenings = ({ isModel, setIsModel, setJobFilterCol }: ModalProps) => {
    const [columns, setColumns] = useState(JobOpeningsEdit);


    const handleSubmit = async () => {
        setJobFilterCol(columns)
        setIsModel(!isModel)
    }


    const handleToggle = (name: string) => {
        setColumns((prev) =>
            prev.map((col) =>
                col.name === name ? { ...col, isChecked: !col.isChecked } : col
            )
        );
    };

    return (
        <Dialog
            open={isModel}
            onOpenChange={(e) => {
                setIsModel(e)
            }}
        >
            <DialogContent className="overflow-y-auto bg-white max-h-[80vh] max-w-[70vw] rounded-[20px] scrollbar-hide p-6">
                <DialogTitle className="border-b border-b-[#C8C4C4] pb-4">Edit Columns View</DialogTitle>
                <div className="max-h-[60vh] overflow-auto">
                    <div className="grid items-center grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                        {" "}
                        {/* Adjusted grid */}

                        {columns?.map((col) => (
                            <label key={col.name} className="flex items-center gap-2">
                                <input data-ui="field"
                                    type="checkbox"
                                    checked={col.isChecked}
                                    onChange={() => handleToggle(col.name)}
                                />
                                <span className='uppercase'>{col.label}</span>
                            </label>
                        ))}
                    </div>
                </div>
                <div className="flex justify-center gap-5 p-2">
                    <button data-ui="button"
                        className="px-8 py-2 text-lg text-black bg-transparent border rounded-lg border-slate-700 w-max"
                        onClick={() => {
                            setIsModel(false)
                        }}>
                        Close
                    </button>
                    <button data-ui="button" data-variant="primary"
                        className="w-max text-white text-lg bg-[#4F46E5] px-8 py-2 rounded-lg"
                        onClick={handleSubmit}
                    >
                        Save
                    </button>
                </div>
            </DialogContent>
        </Dialog>
    )
}

export default JobOpenings