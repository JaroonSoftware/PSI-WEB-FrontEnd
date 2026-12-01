import React, { useState, useEffect } from "react";
import { Table, Card, DatePicker, Button, Space } from "antd";
import ReportService from "services/Report.service.js";
import dayjs from "dayjs";
import { formatMoney } from "utils/utils.js";
import { PiPrinterFill } from "react-icons/pi";
import { buildFactoryRows } from "./buildFactoryRows";
import "./UIFactoryReport.css";

const MAX_SELECTABLE_DATE = dayjs("2025-11-01");
const UIFactoryReport = () => {
  const [dataList, setDataList] = useState([]);
  const [date, setDate] = useState(() => {
    const now = dayjs();
    return now.isBefore(MAX_SELECTABLE_DATE, "day") ? MAX_SELECTABLE_DATE : now;
  });

  const disabledDate = (current) => {
    if (!current) return false;
    return current.isBefore(MAX_SELECTABLE_DATE, "day");
  };

  const fetchReport = (value) => {
    ReportService.FactoryReport({ dateQuery: value }).then((res) => {
      if (res.status === 200) setDataList(buildFactoryRows(res.data.items));
    });
  };

  useEffect(() => {
    // เรียกใช้ fetchReport เมื่อคอมโพเนนต์ถูกโหลด
    fetchReport(date ? date.format("YYYY/MM/DD") : undefined);
  }, [date]);

  const columns = [
    {
      title: "ผลิตภัณฑ์",
      dataIndex: "productcolumn",
      key: "productcolumn",
      align: "center",
      colSpan: 2,
      onCell: (record) => ({ rowSpan: record.rowSpan }),
    },
    {
      title: "ผลิตภัณฑ์2",
      dataIndex: "productname",
      key: "productname",
      align: "center",
      colSpan: 0,
    },
    {
      title: "รายงานการผลิต",
      children: [
        {
          title: "Daily",
          dataIndex: "daily",
          key: "daily",
          align: "center",
          render: (v) => {
            return v !== undefined && v !== null && v !== "" && v !== 0
              ? formatMoney(v, 0)
              : "-";
          },
        },
        {
          title: "Total Act.",
          dataIndex: "total_act",
          key: "total_act",
          align: "center",
          render: (v) => {
            return v !== undefined && v !== null && v !== "" && v !== 0
              ? formatMoney(v, 0)
              : "-";
          },
        },
        {
          title: "Previous Month",
          dataIndex: "actual",
          key: "actual",
          align: "center",
          render: (v) => {
            return v !== undefined && v !== null && v !== "" && v !== 0
              ? formatMoney(v, 0)
              : "-";
          },
        },
      ],
    },
    {
      title: "ยอดจ่ายสินค้า",
      children: [
        {
          title: "Date",
          dataIndex: "sold_daily",
          key: "sold_daily",
          align: "center",
          render: (v) => {
            return v !== undefined && v !== null && v !== "" && v !== 0
              ? formatMoney(v, 0)
              : "-";
          },
        },
        {
          title: "Month",
          dataIndex: "sold_total_act",
          key: "sold_total_act",
          align: "center",
          render: (v) => {
            return v !== undefined && v !== null && v !== "" && v !== 0
              ? formatMoney(v, 0)
              : "-";
          },
        },
        {
          title: "Previous Month",
          dataIndex: "sold_actual",
          key: "sold_actual",
          align: "center",
          render: (v) => {
            return v !== undefined && v !== null && v !== "" && v !== 0
              ? formatMoney(v, 0)
              : "-";
          },
        },
      ],
    },
    {
      title: "สินค้าคงเหลือ",
      children: [
        {
          title: "PSI",
          dataIndex: "stock",
          key: "stock",
          align: "center",
          render: (v) => {
            return v !== undefined && v !== null && v !== "" && v !== 0
              ? formatMoney(v, 0)
              : "-";
          },
        },
        {
          title: "No Test",
          dataIndex: "no_test",
          key: "no_test",
          align: "center",
          render: (v) => {
            return v !== undefined && v !== null && v !== "" && v !== 0
              ? formatMoney(v, 0)
              : "-";
          },
        },
      ],
    },
  ];

  return (
    <>
      <Card className="card-dashboard" style={{ minHeight: "800px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <h1 style={{ fontSize: "18px" }}>Factory - Report</h1>
          <Space>
            <DatePicker
              onChange={(v) => {
                if (!v) return;
                if (v.isBefore(MAX_SELECTABLE_DATE, "day")) {
                  setDate(MAX_SELECTABLE_DATE);
                  return;
                }
                setDate(v);
              }}
              format={"DD/MM/YYYY"}
              value={date}
              disabledDate={disabledDate}
              inputReadOnly
            />
            <Button
              icon={<PiPrinterFill style={{ fontSize: "1.1rem" }} />}
              onClick={() => {
                const base = window.location.pathname.startsWith("/webpsi") ? "/webpsi" : "";
                const url = `${base}/factory-report-print/${date?.format("YYYY-MM-DD")}`;
                const w = window.open(url, "PSI_FACTORY_PRINT");
                if (w) w.focus();
              }}
            >
              Print
            </Button>
          </Space>
        </div>

        <Table
          className="factory-report-table"
          rowClassName={(record, idx) =>
            record.productname === "Total" ? "row-total" : idx % 2 !== 0 ? "row-stripe" : ""
          }
          dataSource={dataList}
          columns={columns}
          style={{ marginTop: "1rem" }}
          pagination={false}
          scroll={{ x: 800 }}
          size="small"
          bordered
          summary={(pageData) => {
            // รวมเฉพาะแถวที่ productname === "Total"
            const totalRows = pageData.filter(
              (row) => row.productname === "Total"
            );

            // ฟังก์ชันรวมค่าทุกคอลัมน์
            const sumCol = (col) =>
              totalRows.reduce((sum, row) => sum + (row[col] || 0), 0);

            const grandTotalDaily = sumCol("daily");
            const grandTotalTotalAct = sumCol("total_act");
            const grandTotalActual = sumCol("actual");
            const grandTotalSoldDaily = sumCol("sold_daily");
            const grandTotalSoldTotalAct = sumCol("sold_total_act");
            const grandTotalSoldActual = sumCol("sold_actual");
            const grandTotalPsi = sumCol("stock");
            const grandTotalNoTest = sumCol("no_test");

            return (
              <Table.Summary.Row align="center">
                <Table.Summary.Cell index={0} colSpan={2}>
                  <b>Grand Total</b>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={2}>
                  <b>{grandTotalDaily.toLocaleString()}</b>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={3}>
                  <b>{grandTotalTotalAct.toLocaleString()}</b>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={4}>
                  <b>{grandTotalActual.toLocaleString()}</b>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={5}>
                  <b>{grandTotalSoldDaily.toLocaleString()}</b>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={6}>
                  <b>{grandTotalSoldTotalAct.toLocaleString()}</b>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={7}>
                  <b>{grandTotalSoldActual.toLocaleString()}</b>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={8}>
                  <b>{grandTotalPsi.toLocaleString()}</b>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={9}>
                  <b>{grandTotalNoTest.toLocaleString()}</b>
                </Table.Summary.Cell>
              </Table.Summary.Row>
            );
          }}
        />
      </Card>
    </>
  );
};
export default UIFactoryReport;
