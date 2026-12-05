import React, { useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from '../ui/dialog';
import Image from 'next/image';
import { IoClose } from 'react-icons/io5';
import Link from 'next/link';
import { GoLink } from "react-icons/go";
import { useRouter } from 'next/navigation';
import { useAppDispatch } from '@/redux/store';
import { countHandler, jobHandler } from '@/redux/slice/jobPostingSlice';
import { setEditFieldData } from '@/redux/slice/editFieldSlice';
import { setEditCandidateData } from '@/redux/slice/editCandidateSlice';

interface SocialIcon {
  icon: React.ReactNode;
  link: string;
  bgColor?: string;
}

interface CommonModalProps {
  isOpen: boolean;
  setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  title?: string;
  description?: string;
  showCopyLink?: boolean;
  shareOptions?: boolean;
  socialIcons?: SocialIcon[];
  candidateId?: number;
}

function SuccessModal({
  isOpen,
  setIsOpen,
  title = 'Success!',
  description = 'The action has been successfully completed.',
  showCopyLink = false,
  shareOptions = false,
  socialIcons = [],
  candidateId
}: CommonModalProps) {
  const router = useRouter()
  const dispatch = useAppDispatch();
  const [copied, setCopied] = useState<boolean>(false);
  const copyUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const handleCopy = async () => {
    try {
      const url = `${copyUrl}/candidate/apply/${candidateId}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy!', err);
    }
  };

  const handelOnClose = () => {
    dispatch(countHandler(0));
    dispatch(jobHandler({
      jobTitle: "",
      companyName: "",
      location: "", // Changed from [] to ""
      jobDescription: "",
      noOfOpenings: 0,
      budget: 0,
      recruiter: "",
      jobLink: "",
      hiringDueDate: "",
      hiringFlow: "",
      workMode: "",
      jobType: "",
      status: ""
    }))
    dispatch(setEditFieldData([]));
    dispatch(setEditCandidateData([]));
    router.push("/job-openings");
    setIsOpen(false)
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      // Only allow closing if triggered from inside (e.g. button)
      if (!open) return; // prevent outside click close
    }}>
      <DialogContent className='overflow-y-auto bg-white max-h-[80vh] w-[50vw] rounded-[34px] [&>button]:hidden p-0'>
        <DialogTitle className='hidden'>Modal</DialogTitle>

        <div className='relative'>
          <div className='h-[40vh] bg-[#7A72FF] flex justify-center items-center'>
            <button data-ui="button"
              className='z-50 absolute top-4 right-4 border-[3px] border-white rounded-full p-1'
              onClick={() => handelOnClose()}
            >
              <IoClose size={25} color='white' />
            </button>
            <Image
              src='/img/tick.svg'
              alt='Tick'
              height={200}
              width={200}
              className='h-fit w-fit'
            />
          </div>

          <div className='flex flex-col items-center justify-center gap-3 h-[40vh]'>
            <h1 data-ui="title" className='text-[#242424] font-semibold text-[38px] text-center'>{title}</h1>
            <p className='font-medium text-[20px] text-[#242424] text-center'>{description}</p>

            {showCopyLink && (
              <button data-ui="button" onClick={handleCopy} className='px-4 py-2 bg-[#E5E8FF] text-[#7A72FF] font-semibold text-[16px] rounded-lg flex items-center gap-2'>
                <GoLink size={20} />
                {copied ? 'Copied!' : 'Copy Link'}
              </button>
            )}

            {shareOptions && socialIcons.length > 0 && (
              <div className='flex flex-col items-center gap-2 mt-4'>
                <p className='text-[#626262] underline underline-offset-2 font-medium mb-2'>
                  Share on Social Media
                </p>
                <div className='flex gap-6'>
                  {socialIcons?.map((item, idx) => (
                    <Link
                      key={idx}
                      href={item.link}
                      target='_blank'
                      rel='noopener noreferrer'
                      className={`${item.bgColor ? "p-4" : ""} rounded-full`}
                      style={{ backgroundColor: item.bgColor }}
                    >
                      {item.icon}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default SuccessModal;
