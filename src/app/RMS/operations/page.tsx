import PrivateLayout from "@/components/Layout/PrivateLayout";
import { RecruitmentOperations } from "@/features/jobs/RecruitmentOperations";
// Prototype: new screens/operations.html
export default function Page(){return <PrivateLayout><div className="hv" data-page="operations"><RecruitmentOperations/></div></PrivateLayout>;}
