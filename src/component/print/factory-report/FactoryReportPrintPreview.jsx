/* eslint-disable react-hooks/exhaustive-deps */
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { useReactToPrint } from "react-to-print";
import { Button, Table, Typography } from "antd";
import { PiPrinterFill } from "react-icons/pi";
import dayjs from "dayjs";

import ReportService from "services/Report.service";
import useDimensions from "hook/useDimensions";
import { formatMoney } from "utils/utils";

import { buildFactoryRows } from "pages/report/factory/buildFactoryRows";
import "./factory-report.css";

const { Title, Text } = Typography;

function FactoryReportPrintPreview() {
  const { date } = useParams();
  const componentRef = useRef(null);
  const { width: viewportWidth, height: viewportHeight } = useDimensions();

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  const fmt = (v) =>
    v !== undefined && v !== null && v !== "" && v !== 0 ? formatMoney(v, 0) : "-";

  const previewScale = useMemo(() => {
    const mmToPx = 96 / 25.4;
    const pageWidthPx = 305 * mmToPx;
    const pageHeightPx = 218 * mmToPx;
    const availableWidth = Math.max(viewportWidth - 48, 320);
    const availableHeight = Math.max(viewportHeight - 120, 320);
    return Math.min(1, availableWidth / pageWidthPx, availableHeight / pageHeightPx);
  }, [viewportWidth, viewportHeight]);

  const handlePrint = useReactToPrint({
    content: () => componentRef.current,
    documentTitle: "factory-report",
    pageStyle: `
      @page { size: A4 landscape !important; margin: 0 !important; }
      @media print {
        html, body { width: 297mm; height: auto; margin: 0 !important;
          -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        .factory-report-page-form { width: 297mm; height: auto; overflow: visible; padding: 4mm 5mm; }
        .ant-table { font-size: 9px !important; }
        .ant-table-cell { padding: 1px 3px !important; border-width: 1px !important; border-color: #1565c0 !important; }
        .ant-table-thead > tr > th, .ant-table-thead > tr > td {
          background-color: #c8e6c9 !important; font-weight: 600 !important; -webkit-print-color-adjust: exact !important; }
        .ant-table-tbody > tr > td { background-color: #fffde7 !important; -webkit-print-color-adjust: exact !important; }
        .ant-table-tbody tr.row-stripe > td { background-color: #e0f7fa !important; -webkit-print-color-adjust: exact !important; }
        .ant-table-tbody tr.row-total > td { background-color: #a5d6a7 !important; font-weight: bold; -webkit-print-color-adjust: exact !important; }
        .ant-table-summary > tr > td { background-color: #a5d6a7 !important; font-weight: bold; -webkit-print-color-adjust: exact !important; }
        .print-header { margin-bottom: 4px !important; }
      }
    `,
    removeAfterPrint: true,
  });

  const columns = useMemo(() => [
    {
      title: "ผลิตภัณฑ์",
      dataIndex: "productcolumn",
      key: "productcolumn",
      align: "center",
      colSpan: 2,
      onCell: (record) => ({ rowSpan: record.rowSpan }),
    },
    { title: "ผลิตภัณฑ์2", dataIndex: "productname", key: "productname", align: "center", colSpan: 0 },
    {
      title: "รายงานการผลิต",
      children: [
        { title: "Daily", dataIndex: "daily", key: "daily", align: "center", render: fmt },
        { title: "Total Act.", dataIndex: "total_act", key: "total_act", align: "center", render: fmt },
        { title: "Previous Month", dataIndex: "actual", key: "actual", align: "center", render: fmt },
      ],
    },
    {
      title: "ยอดจ่ายสินค้า",
      children: [
        { title: "Date", dataIndex: "sold_daily", key: "sold_daily", align: "center", render: fmt },
        { title: "Month", dataIndex: "sold_total_act", key: "sold_total_act", align: "center", render: fmt },
        { title: "Previous Month", dataIndex: "sold_actual", key: "sold_actual", align: "center", render: fmt },
      ],
    },
    {
      title: "สินค้าคงเหลือ",
      children: [
        { title: "PSI", dataIndex: "stock", key: "stock", align: "center", render: fmt },
        { title: "No Test", dataIndex: "no_test", key: "no_test", align: "center", render: fmt },
      ],
    },
  ], []);

  useEffect(() => {
    if (!date) return;
    setLoading(true);
    ReportService.FactoryReport({ dateQuery: date })
      .then((res) => {
        if (res.status === 200) setData(buildFactoryRows(res.data.items));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [date]);

  return (
    <div
      className="page-show factory-report-print"
      id="factory-report"
      style={{ "--preview-scale": previewScale }}
    >
      <div className="title-preview no-print">
        <Button onClick={handlePrint} icon={<PiPrinterFill style={{ fontSize: "1.1rem" }} />}>
          PRINT
        </Button>
      </div>

      <div className="print-layout-page">
        <div ref={componentRef} className="print-area factory-report-page-form">
          <div className="print-header">
            <Title level={5} style={{ margin: 0, textAlign: "center" }}>Factory Report</Title>
            <Text style={{ display: "block", textAlign: "center", fontSize: 11 }}>
              วันที่: {date ? dayjs(date).format("DD/MM/YYYY") : "-"}
            </Text>
          </div>

          <Table
            size="small"
            bordered
            rowKey={(r) => r.key || r.code}
            rowClassName={(record, idx) =>
              record.productname === "Total" ? "row-total" : idx % 2 !== 0 ? "row-stripe" : ""
            }
            dataSource={data}
            columns={columns}
            loading={loading}
            pagination={false}
            summary={(pageData) => {
              const totalRows = pageData.filter((r) => r.productname === "Total");
              const sumCol = (col) => totalRows.reduce((s, r) => s + (r[col] || 0), 0);
              const cell = (idx, val) => (
                <Table.Summary.Cell index={idx} align="center">
                  <b>{val ? formatMoney(val, 0) : "-"}</b>
                </Table.Summary.Cell>
              );
              return (
                <Table.Summary.Row align="center">
                  <Table.Summary.Cell index={0} colSpan={2}><b>Grand Total</b></Table.Summary.Cell>
                  {cell(2, sumCol("daily"))}
                  {cell(3, sumCol("total_act"))}
                  {cell(4, sumCol("actual"))}
                  {cell(5, sumCol("sold_daily"))}
                  {cell(6, sumCol("sold_total_act"))}
                  {cell(7, sumCol("sold_actual"))}
                  {cell(8, sumCol("stock"))}
                  {cell(9, sumCol("no_test"))}
                </Table.Summary.Row>
              );
            }}
          />
        </div>
      </div>
    </div>
  );
}

export default FactoryReportPrintPreview;
