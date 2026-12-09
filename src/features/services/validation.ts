export function validNigerianPhone(phone: string): boolean {
  return /^0(70|80|81|90|91)\d{8}$/.test(phone);
}
