import React, { useState } from 'react'
import { InterviewsEdit } from '@/constants/SelectionData';
import HvModal from '../rms-hv/HvModal';

interface ModalProps {
    isModel: boolean
    setIsModel: React.Dispatch<React.SetStateAction<boolean>>
    setTitleCol: React.Dispatch<React.SetStateAction<object>>
}

// "Edit Columns View" in the prototype modal (new screens/interviews.html #cols). Same toggles, Close and Save.
const Interviews = ({ isModel, setIsModel, setTitleCol }: ModalProps) => {
    const [columns, setColumns] = useState(InterviewsEdit);

    const handleSubmit = async () => {
        setTitleCol(columns)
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
        <HvModal open={isModel} onClose={() => setIsModel(false)} title="Edit Columns View" icon="settings2" width={420}
            footer={<><button type="button" className="btn" onClick={() => setIsModel(false)}>Close</button><button type="button" className="btn primary" onClick={handleSubmit}>Save</button></>}>
            <div className="list">
                {columns?.map((col) => (
                    <label key={col.name} className="li" style={{ cursor: "pointer" }}>
                        <input type="checkbox" className="chk" checked={col.isChecked} onChange={() => handleToggle(col.name)} />
                        <div className="t"><b style={{ textTransform: "uppercase" }}>{col.label}</b></div>
                    </label>
                ))}
            </div>
        </HvModal>
    )
}

export default Interviews
