/**
 * Reports module boundary.
 * Owns learner "Report a mistake" reports, the CMS reports queue, and the
 * editorial quality metric (errors per 1,000 published items).
 */
export {
  getContentQuality,
  listReportsForAdmin,
  reportCard,
  resolveReportForAdmin,
} from "./reports.service";
export { errorsPer1000 } from "./reports.domain";
