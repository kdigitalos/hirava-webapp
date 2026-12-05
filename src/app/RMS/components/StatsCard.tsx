import React from "react";
type StatsCardProps={title:string;value:number;color:string;bgColor?:string;tColor?:string};
const StatsCard:React.FC<StatsCardProps>=({title,value,color})=><div className="workspace-stat"><span>{title}</span><strong className={color === "text-white" ? "text-violet-600" : color}>{value}</strong></div>;
export default StatsCard;
