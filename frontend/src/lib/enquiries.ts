
import { supabase } from "./supabase";

export type PropertyEnquiry = {
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  message: string;
  propertyTitle: string;
  propertyLocation: string;
  propertyPrice: string;
};

export async function submitPropertyEnquiry(
  enquiry: PropertyEnquiry
): Promise<string> {
  const { data, error } = await supabase.rpc(
    "submit_property_enquiry",
    {
      p_buyer_name: enquiry.buyerName.trim(),
      p_buyer_email: enquiry.buyerEmail.trim(),
      p_buyer_phone: enquiry.buyerPhone.trim(),
      p_message: enquiry.message.trim(),
      p_property_title: enquiry.propertyTitle.trim(),
      p_property_location: enquiry.propertyLocation.trim(),
      p_property_price: enquiry.propertyPrice.trim(),
    }
  );

  if (error) {
    throw error;
  }

  return data as string;
}
