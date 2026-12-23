import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { AccessibilityInfo, Pressable, TextInput } from "react-native";
import { afterEach, expect, it, vi } from "vitest";
import { DatePicker } from "../src/date-picker.js";
import { DateEntry } from "../src/date-entry.js";
import { Calendar } from "../src/calendar.js";
import { Sheet } from "../src/overlays.js";
import { HjmNativeProvider } from "../src/provider.js";
import type { DatePickerDescriptor } from "@hjmds/design-contracts/components/date-picker";
import { createCalendarMonthCells } from "@hjmds/design-contracts/components/calendar";
(globalThis as {IS_REACT_ACT_ENVIRONMENT?:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
let tree:ReactTestRenderer|undefined;
afterEach(()=>{act(()=>tree?.unmount());tree=undefined;});
const render=(ui:React.ReactNode)=>act(()=>{const wrapped=<HjmNativeProvider>{ui}</HjmNativeProvider>;if(tree)tree.update(wrapped);else tree=create(wrapped,{createNodeMock:()=>({})});});
const grid={todayDate:"2026-10-01",cells:Array.from({length:7},(_,i)=>({date:`2026-10-0${i+1}`})),weekdayLabels:["Su","Mo","Tu","We","Th","Fr","Sa"] as const};
const base={label:"Date",grid,displayValue:null,placeholder:"Choose"};
const picker=(descriptor:DatePickerDescriptor)=><DatePicker descriptor={descriptor} monthLabel="October" clearLabel="Clear" closeLabel="Close" composeAccessibleName={d=>d.date}/>;
it.each(["readOnly","disabled"] as const)("closes the open Native picker when %s changes",state=>{
 const changed=vi.fn();const opened=vi.fn();render(picker({...base,defaultOpen:true,onSelectionChange:changed,onOpenChange:opened}));render(picker({...base,defaultOpen:true,[state]:true,onSelectionChange:changed,onOpenChange:opened}));
 expect(tree!.root.findByType(Sheet).props.open).toBe(false);expect(changed).not.toHaveBeenCalled();expect(opened).toHaveBeenLastCalledWith(false,"programmatic");
});
it("keeps current-date activation and clear distinct from cancellation",()=>{
 const changed=vi.fn();const opened=vi.fn();const ui=(date:string)=>picker({...base,selectedDate:date,onSelectionChange:changed,displayValue:date,defaultOpen:true,onOpenChange:opened});
 render(ui("2026-10-01"));render(ui("2026-10-02"));
 expect(tree!.root.findByType(Calendar).props.descriptor.selectedDate).toBe("2026-10-02");
 const day=tree!.root.findAllByType(Pressable).find(n=>n.props.accessibilityLabel==="2026-10-02")!;act(()=>day.props.onPress());expect(changed).toHaveBeenLastCalledWith("2026-10-02","activate");expect(opened).toHaveBeenLastCalledWith(false,"selection");
 const clear=tree!.root.findAllByType(Pressable).find(n=>n.props.accessibilityLabel==="Clear")!;act(()=>clear.props.onPress());expect(changed).toHaveBeenLastCalledWith(null,"clear");
 act(()=>tree!.root.findByType(Sheet).props.onOpenChange(false,{reason:"outside"}));expect(changed).toHaveBeenCalledTimes(2);
});
it.each([["back","escape"],["escape","escape"],["outside","outside"],["swipe","outside"],["close-action","trigger"],["programmatic","programmatic"]] as const)("reports a sheet closed by %s as %s",(from,reason)=>{
 const opened=vi.fn();render(picker({...base,defaultOpen:true,onOpenChange:opened}));
 act(()=>tree!.root.findByType(Sheet).props.onOpenChange(false,{reason:from}));
 expect(opened).toHaveBeenCalledExactlyOnceWith(false,reason);
});
it("forwards DateEntry blur once without submitting another value",()=>{
 const changed=vi.fn();const blurred=vi.fn();render(<DateEntry value={{year:"2026",month:"10",day:"13"}} onValueChange={changed} onBlur={blurred} order={["year","month","day"]} labels={{label:"Date",year:"Year",month:"Month",day:"Day"}} parse={()=>({status:"valid",value:"2026-10-13"})} formatIssue={()=>"Invalid"}/>);
 const input=tree!.root.findAllByType(TextInput)[0]!;act(()=>{input.props.onSubmitEditing?.({nativeEvent:{text:"2026"}});input.props.onBlur({});});expect(changed).not.toHaveBeenCalled();expect(blurred).toHaveBeenCalledExactlyOnceWith("year");
});

it("restores accessible trigger focus after clearing a closed Native picker",()=>{
 const focus=vi.spyOn(AccessibilityInfo,"setAccessibilityFocus");
 try {
  render(picker({...base,defaultSelectedDate:"2026-10-01",displayValue:"October 1"}));
  focus.mockClear();
  const clear=tree!.root.findAllByType(Pressable).find(n=>n.props.accessibilityLabel==="Clear")!;
  act(()=>clear.props.onPress());
  expect(tree!.root.findAllByType(Pressable).some(n=>n.props.accessibilityLabel==="Clear")).toBe(false);
  expect(focus).toHaveBeenCalledExactlyOnceWith(1);
 } finally {focus.mockRestore();}
});

// 2026-12-13: a month-building grid without a controlled month pages itself (a generated D-day mini-app was stuck in
// the month it rendered: only a caller holding the month could page, and it had not).
const monthGrid=(month:string)=>({todayDate:"2026-10-01",cells:createCalendarMonthCells(month),weekdayLabels:grid.weekdayLabels});
const monthName=(month:string)=>`month ${month}`;
const selfPaging=(descriptor:Partial<DatePickerDescriptor>,extra:{monthNavigationLabels?:{previous:string;next:string}}={})=><DatePicker descriptor={{...base,grid:monthGrid,...descriptor} as DatePickerDescriptor} monthLabel={monthName} clearLabel="Clear" closeLabel="Close" composeAccessibleName={d=>d.date} {...extra}/>;
const dismissed=()=>{for(const modal of tree!.root.findAll(node=>typeof node.type!=="string"&&typeof node.props.onDismiss==="function"))act(()=>modal.props.onDismiss());};
const press=(label:string)=>{const target=tree!.root.findAllByType(Pressable).find(n=>n.props.accessibilityLabel===label);if(!target)throw new Error(`no ${label}`);act(()=>target.props.onPress());};
it("pages its own months from a month-building grid, naming each button by the month it opens",()=>{
 const paged=vi.fn();render(selfPaging({defaultOpen:true,defaultFocusedMonth:"2026-10",onFocusedMonthChange:paged}));
 const calendar=()=>tree!.root.findByType(Calendar).props;
 expect(calendar()).toMatchObject({previousMonth:{month:"2026-09",label:"month 2026-09"},nextMonth:{month:"2026-11",label:"month 2026-11"}});
 press("month 2026-11");
 expect(calendar().descriptor).toMatchObject({focusedMonth:"2026-11",monthLabel:"month 2026-11"});
 expect(calendar().descriptor.grid.cells.some((cell:{date?:string})=>cell.date==="2026-11-30")).toBe(true);
 expect(paged).toHaveBeenLastCalledWith("2026-11","next");
});
it("reopens a self-paging picker at the committed date's month",()=>{
 const changed=vi.fn();render(selfPaging({defaultFocusedMonth:"2026-10",onSelectionChange:changed}));
 press("Date, Choose");press("month 2026-11");press("2026-11-12");
 // The Sheet reopens only after the native Modal reports its dismissal; the mock never fires it on its own.
 expect(changed).toHaveBeenLastCalledWith("2026-11-12","activate");
 dismissed();press("Date, Choose");press("month 2026-12");
 act(()=>tree!.root.findByType(Sheet).props.onOpenChange(false,{reason:"outside"}));
 dismissed();press("Date, Choose");
 expect(tree!.root.findByType(Calendar).props.descriptor.focusedMonth).toBe("2026-11");
});
it("uses product names for the paging buttons and rejects ambiguous paging setups",()=>{
 render(selfPaging({defaultOpen:true,defaultFocusedMonth:"2026-10"},{monthNavigationLabels:{previous:"Previous month",next:"Next month"}}));
 expect(tree!.root.findByType(Calendar).props.nextMonth).toEqual({month:"2026-11",label:"Next month"});
 vi.spyOn(console,"error").mockImplementation(()=>undefined);
 expect(()=>render(<DatePicker descriptor={{...base,grid:monthGrid,defaultFocusedMonth:"2026-10"}} monthLabel="October" clearLabel="Clear" closeLabel="Close" composeAccessibleName={d=>d.date}/>)).toThrow(/monthLabel as a function/);
});
