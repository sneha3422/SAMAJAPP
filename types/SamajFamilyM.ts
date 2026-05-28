export interface SamajFamilyM {
  Id: string;
  UserId: string;

  FullName?: string;
  Dob?: string;
  Gender?: string;
  Relation?: string;
  Profession?: string;
  Education?: string;
  MartialStatus?: string;

  CreatedBy?: string;
  CreatedOn?: Date;
  UpdatedBy?: string;
  UpdatedOn?: Date;

  Status?: number;
  Image?: string;
  MobileNo?: string;
  AadharNo?: string;
  MaskAadhar?: string;
}