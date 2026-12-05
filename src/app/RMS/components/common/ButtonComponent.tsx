"use client"

import React from "react"

type ButtonProps = {
  text: string
  onClick?: () => void
  icon?: React.ReactNode
  bgColor?: string
  color?: string
  borderColor?: string 
}

const ButtonComponent: React.FC<ButtonProps> = ({
  text,
  onClick,
  icon,
  bgColor = "bg-transparent",
  color = "text-white",
  borderColor = "border-transparent", 
}) => {
  return (
    <button data-ui="button" data-variant={bgColor.includes("600") ? "primary" : "secondary"}
      onClick={onClick}
      className={`workspace-action flex items-center md:gap-2 gap-2 md:px-4 px-2 py-2 text-sm md:text-base rounded-md ${bgColor} ${color} ${borderColor} border`}
    >
      {icon && <span>{icon}</span>}
      <span>{text}</span>
    </button>
  )
}

export default ButtonComponent
