"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import Image from "next/image"
import SuccessModal from "../common/SuccessModal"
import { useCreateTemplateMutation, useGetTemplatesQuery } from "@/redux/services/templateApi"
import { toast } from "react-toastify"
import Loader from "@/components/Loader"
import dynamic from "next/dynamic"
import RichTextEditor from './RichTextEditor'

const Editor = dynamic(
  () => import('./RichTextEditor'),
  {
    loading: () => <p>Loading editor...</p>,
    ssr: false
  }
);
interface CreateTemplateProps {
  isTemplateOpen: boolean
  setIsTemplateOpen: React.Dispatch<React.SetStateAction<boolean>>
  isTemplateCreate: boolean
  setIsTemplateCreate: React.Dispatch<React.SetStateAction<boolean>>
  successModal: boolean
  setSuccessModal: React.Dispatch<React.SetStateAction<boolean>>
  onTemplateSelect?: (templateBody: string) => void
}

const CreateTemplate = ({
  isTemplateOpen,
  setIsTemplateOpen,
  isTemplateCreate,
  setIsTemplateCreate,
  successModal,
  setSuccessModal,
  onTemplateSelect,
}: CreateTemplateProps) => {
  // API hooks
  const { data: templatesData, isLoading: isLoadingTemplates, refetch } = useGetTemplatesQuery()
  const [createTemplate, { isLoading: isCreating }] = useCreateTemplateMutation()

  // Form state
  const [subject, setSubject] = useState("")
  const [body, setBody] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Form validation errors
  const [errors, setErrors] = useState<{
    subject?: string
    body?: string
  }>({})

  // Validation function
  // const validateForm = () => {
  //   const newErrors: typeof errors = {}

  //   // Subject validation
  //   if (!subject.trim()) {
  //     newErrors.subject = "Subject is required"
  //   } else if (subject.trim().length < 3) {
  //     newErrors.subject = "Subject must be at least 3 characters long"
  //   }

  //   // Body validation
  //   if (!body.trim()) {
  //     newErrors.body = "Body is required"
  //   } else if (body.replace(/<[^>]*>/g, "").trim().length < 10) {
  //     newErrors.body = "Body must be at least 10 characters long"
  //   }

  //   setErrors(newErrors)
  //   return Object.keys(newErrors).length === 0
  // }

  // Handle template selection
  const handleTemplateClick = (template: any) => {
    if (onTemplateSelect) {
      onTemplateSelect(template.body)
      toast.success(`Template "${template.subject}" applied successfully!`)
    }
  }

  // Handle form submission
  const handleSave = async () => {
    // Prevent multiple submissions
    if (isSubmitting || isCreating) {
      return
    }

    // Clear previous errors
    setErrors({})



    setIsSubmitting(true)

    try {
      console.log("Creating template with data:", {
        subject: subject.trim(),
        body: body,
      })

      const result = await createTemplate({
        subject: subject.trim(),
        body: body,
      })

      console.log("Create template result:", result)

      // Check if the result has data (successful response)
      if ("data" in result && result.data) {
        const { data } = result

        if (data.message && data.data) {
          // Show success toast
          toast.success(`Template created successfully!`)

          // Reset form
          setSubject("")
          setBody("")
          setErrors({})

          // Close create modal
          setIsTemplateCreate(false)

          // Show success modal
          setSuccessModal(true)

          // Refetch templates to update the list
          refetch()
        } else {
          toast.error("Failed to create template")
        }
      }
    } catch (err: any) {
      console.error("Unexpected error:", err)
      toast.error("An unexpected error occurred. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  // Function to truncate text to 3 lines
  const truncateText = (text: string, maxLength = 150) => {
    const plainText = text.replace(/<[^>]*>/g, "")
    if (plainText.length <= maxLength) return plainText
    return plainText.substring(0, maxLength) + "..."
  }

  // Reset form when modal closes
  useEffect(() => {
    if (!isTemplateCreate) {
      setSubject("")
      setBody("")
      setErrors({})
    }
  }, [isTemplateCreate])

  return (
    <div>
      <Dialog open={isTemplateOpen} onOpenChange={setIsTemplateOpen}>
        <DialogContent className="overflow-y-auto bg-white h-[90vh] p-6">
          <DialogTitle className="">
            <button data-ui="button"
              className="text-[#5F65FA] bg-[#E0E7FF] font-semibold px-6 py-2.5 rounded-[10px] disabled:opacity-50"
              onClick={() => setIsTemplateCreate(true)}
              disabled={isLoadingTemplates}
            >
              Create Template
            </button>
          </DialogTitle>

          {isLoadingTemplates ? (
            <div className="flex justify-center items-center h-64">
              <span className="ml-2">Loading templates...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-y-6 gap-x-8 p-1 w-full md:grid-cols-2 md:p-4">
              {templatesData?.data && templatesData.data.length > 0 ? (
                templatesData.data.map((template) => (
                  <div
                    key={template.id}
                    className="cursor-pointer rounded-[20px] p-4 transition-all bg-[#E0E7FF] hover:bg-[#D1D9FF] hover:shadow-md transform hover:scale-[1.02]"
                    onClick={() => handleTemplateClick(template)}
                  >
                    <div className="flex items-center space-x-4">

                      {/* Fixed Image Container */}
                      <div className="border rounded-md overflow-hidden flex items-center justify-center border-gray-200 w-[120px] h-[160px] shrink-0">
                        <Image
                          src="/img/template.png"
                          alt={template.subject}
                          className="object-contain w-fit h-fit"
                          width={168}
                          height={218}
                        />
                      </div>

                      {/* Text Area takes remaining space */}
                      <div className="flex overflow-hidden flex-col flex-1 gap-1 justify-center">
                        <h3 className="font-semibold text-black text-[22px] break-words">{template.subject}</h3>
                        <p className="text-black text-[18px] font-normal line-clamp-2 break-words">
                          {truncateText(template.body)}
                        </p>
                      </div>

                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-2 py-8 text-center">
                  <p className="text-lg text-gray-500">No templates found. Create your first template!</p>
                </div>
              )}
            </div>

          )}
        </DialogContent>
      </Dialog>

      <Dialog open={isTemplateCreate} onOpenChange={setIsTemplateCreate}>
        <DialogContent className="overflow-y-auto bg-white max-h-[70vh] w-[70vw] p-5">
          <DialogTitle>Create Template</DialogTitle>

          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-xl">Subject</label>
              <input data-ui="field"
                className={`border rounded-[10px] outline-none px-6 py-2.5 w-96 ${errors.subject ? "border-red-500 focus:border-red-500" : "border-[#DDDBDB] focus:border-[#5F65FA]"
                  }`}
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value)
                  // Clear error when user starts typing
                  if (errors.subject) {
                    setErrors((prev) => ({ ...prev, subject: undefined }))
                  }
                }}
                placeholder="Enter template subject"
                disabled={isCreating || isSubmitting}
              />
              {errors.subject && <p className="mt-1 text-sm text-red-500">{errors.subject}</p>}
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xl">Body</label>
              <div className={`${errors.body ? "border border-red-500 rounded-lg" : ""}`}>
                <RichTextEditor
                  value={body}
                  onChange={(data: string) => {
                    setBody(data)
                    // Clear error when user starts typing
                    if (errors.body) {
                      setErrors((prev) => ({ ...prev, body: undefined }))
                    }
                  }}
                  disabled={isCreating || isSubmitting}
                />
              </div>
              {errors.body && <p className="mt-1 text-sm text-red-500">{errors.body}</p>}
            </div>

            <style jsx global>{`
              .ck-editor__editable_inline {
                height: 250px;
                overflow-y: auto;
              }
            `}</style>
          </div>

          <div className="flex gap-4 justify-center items-center pt-2">
            <button data-ui="button"
              className="border border-[#B8B6B6] text-[#242424] rounded-[10px] px-6 py-2 text-lg disabled:opacity-50"
              onClick={() => setIsTemplateCreate(false)}
              disabled={isCreating || isSubmitting}
            >
              Close
            </button>
            <button data-ui="button" data-variant="primary"
              className="bg-[#5F65FA] text-white rounded-[10px] px-6 py-2 border text-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
              onClick={handleSave}
              disabled={isCreating || isSubmitting}
            >
              {isCreating || isSubmitting ? (
                <>
                  <Loader small />
                  <span className="ml-2">Saving...</span>
                </>
              ) : (
                "Save"
              )}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <SuccessModal isOpen={successModal} setIsOpen={setSuccessModal} />

      {/* Full screen loader */}
      <Loader isLoading={isCreating || isSubmitting} />
    </div>
  )
}

export default CreateTemplate
