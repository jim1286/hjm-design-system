import type { Meta, StoryObj } from "@storybook/react-native";
import { ScrollView } from "react-native";
import { Barcode, type BarcodeFormat } from "@hjmds/react-native/barcode";

function Preview({ value, format, label }: Readonly<{ value: string; format: BarcodeFormat; label: string }>) {
  return <ScrollView><Barcode value={value} format={format} label={label} invalidMessage="바코드를 그릴 수 없어요" /></ScrollView>;
}

const meta = { title: "배포/컴포넌트/데이터 표시/바코드", component: Preview, args: { value: "HJM-20261231", format: "code128", label: "회원 바코드" } } satisfies Meta<typeof Preview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Product: Story = { name: "상품 번호", args: { value: "880123456789", format: "ean13", label: "상품 바코드" } };
export const Invalid: Story = { name: "그릴 수 없는 값", args: { value: "회원", format: "code128" } };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
