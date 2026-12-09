/** Height and width use the same 0–100 coordinate space as the 2D stage anchors. */
export function IntakeLocatorPlan() {
  return (
    <svg className="slip-plan" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <pattern id="locator-grid" width="5" height="5" patternUnits="userSpaceOnUse">
          <path d="M0 5V0H5" fill="none" stroke="#72979b" strokeWidth=".12" />
        </pattern>
      </defs>
      <rect width="100" height="100" fill="#132c37" />
      <rect width="100" height="100" fill="url(#locator-grid)" />
      <g stroke="#69858b" strokeWidth=".5" fill="#1a3640">
        <path d="M12 12H81V42H88V66H72V78H27V65H12Z" />
        <path d="M12 45H82V52H12Z" fill="#29454b" />
        <path d="M27 12V45M54 12V45M68 12V45M12 30H27M54 29H81M72 52V66M27 52V65M54 52V78" fill="none" />
      </g>
      <g stroke="#b0c2bd" strokeWidth=".28" fill="none">
        <path d="M8 86H38Q42 86 42 82V78M45 78V84Q45 90 39 90H8" />
        <path d="M9 74H22M9 77H22M9 80H22" />
      </g>
      <path d="M42 65V49H36V20" fill="none" stroke="#a7b9ad" strokeWidth=".48" strokeDasharray="1.4 1.4" />
    </svg>
  );
}
