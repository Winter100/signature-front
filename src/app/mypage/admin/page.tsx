import { redirect } from "next/navigation";
import { creatorApplicationsPath } from "./_features/creator-applications";

const Page = (): never => redirect(creatorApplicationsPath);

export default Page;
