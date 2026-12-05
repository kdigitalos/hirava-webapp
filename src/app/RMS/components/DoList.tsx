// import React from 'react';

// interface DoListProps {
//   dosList: string[];
//   dontsList: string[];
// }

// const DoList: React.FC<DoListProps> = ({ dosList, dontsList }) => {
//   return (
//     <div className="space-y-6 bg-white rounded-[30px] p-5 shadow-sm">
//       {/* Do's Section */}
//       <div className="">
//         <h2 className="text-lg font-bold mb-4">DO'S:-</h2>
//         <ol className="list-decimal list-inside space-y-3">
//           {dosList?.map((item, index) => (
//             <li key={index} className="text-[#545151] text-base">
//                {item}
//             </li>
//           ))}
//         </ol>
//       </div>

//       {/* Don'ts Section */}
//       <div className="">
//         <h2 className="text-lg font-bold mb-4">Don'ts</h2>
//         <ol className="list-decimal list-inside space-y-3">
//           {dontsList?.map((item, index) => (
//             <li key={index} className="text-[#545151] text-base">
//               {item}
//             </li>
//           ))}
//         </ol>
//       </div>
//     </div>
//   );
// };

// export default DoList;

// import { Pencil } from 'lucide-react';
import React from 'react';
import { MdEdit } from 'react-icons/md';

interface DoListProps {
  dosList: string[];
  dontsList: string[];
  isEdit?: boolean;
  color?: string;
}

const DoList: React.FC<DoListProps> = ({
  dosList,
  dontsList,
  isEdit,
  color = 'bg-white'
}) => {
  const renderList = (items: string[]) =>
    items?.length > 0 ? (
      <ol className='list-decimal list-inside space-y-3'>
        {items?.map((item, index) => (
          <li key={index} className='text-[#545151] text-base'>
            {item}
          </li>
        ))}
      </ol>
    ) : (
      <p className='text-sm text-gray-400 italic'>No items available.</p>
    );

  return (
    <div className={`${color} rounded-[30px] p-6 space-y-8`}>
      {/* Do's Section */}
      <section>
        <div className='flex justify-between items-center mb-4'>
          <h2 data-ui="section-title" className='text-lg font-semibold text-[#242424]'>Do's:</h2>
          {isEdit && (
            <MdEdit cursor='pointer' size={18} fill='black' color='black' />
          )}
        </div>
        {renderList(dosList)}
      </section>

      {/* Don'ts Section */}
      <section>
        <div className='flex justify-between items-center mb-4'>
          <h2 data-ui="section-title" className='text-lg font-semibold text-[#242424]'>Don'ts:</h2>
          {isEdit && (
            <MdEdit cursor='pointer' size={18} fill='black' color='black' />
          )}
        </div>
        {renderList(dontsList)}
      </section>
    </div>
  );
};

export default DoList;
