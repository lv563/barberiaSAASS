using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Barberia.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddMultiTenantBarbers : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_WorkingHours_DayOfWeek",
                table: "WorkingHours");

            migrationBuilder.DropIndex(
                name: "IX_BlockedTimeSlots_Date_StartTime",
                table: "BlockedTimeSlots");

            migrationBuilder.DropIndex(
                name: "IX_BlockedDates_Date",
                table: "BlockedDates");

            migrationBuilder.DropIndex(
                name: "IX_Appointments_Date_StartTime",
                table: "Appointments");

            migrationBuilder.AddColumn<Guid>(
                name: "BarberId",
                table: "WorkingHours",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.AddColumn<Guid>(
                name: "BarberId",
                table: "BlockedTimeSlots",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.AddColumn<Guid>(
                name: "BarberId",
                table: "BlockedDates",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.AddColumn<Guid>(
                name: "BarberId",
                table: "AppointmentSettings",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.AddColumn<Guid>(
                name: "BarberId",
                table: "Appointments",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.CreateTable(
                name: "Barbers",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    BusinessName = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    Slug = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    Username = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    PasswordHash = table.Column<string>(type: "text", nullable: false),
                    Email = table.Column<string>(type: "text", nullable: true),
                    Status = table.Column<int>(type: "integer", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Barbers", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_WorkingHours_BarberId_DayOfWeek",
                table: "WorkingHours",
                columns: new[] { "BarberId", "DayOfWeek" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_BlockedTimeSlots_BarberId_Date_StartTime",
                table: "BlockedTimeSlots",
                columns: new[] { "BarberId", "Date", "StartTime" });

            migrationBuilder.CreateIndex(
                name: "IX_BlockedDates_BarberId_Date",
                table: "BlockedDates",
                columns: new[] { "BarberId", "Date" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AppointmentSettings_BarberId",
                table: "AppointmentSettings",
                column: "BarberId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Appointments_BarberId_Date_StartTime",
                table: "Appointments",
                columns: new[] { "BarberId", "Date", "StartTime" },
                unique: true,
                filter: "\"Status\" <> 2");

            migrationBuilder.CreateIndex(
                name: "IX_Barbers_Slug",
                table: "Barbers",
                column: "Slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Barbers_Username",
                table: "Barbers",
                column: "Username",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Barbers");

            migrationBuilder.DropIndex(
                name: "IX_WorkingHours_BarberId_DayOfWeek",
                table: "WorkingHours");

            migrationBuilder.DropIndex(
                name: "IX_BlockedTimeSlots_BarberId_Date_StartTime",
                table: "BlockedTimeSlots");

            migrationBuilder.DropIndex(
                name: "IX_BlockedDates_BarberId_Date",
                table: "BlockedDates");

            migrationBuilder.DropIndex(
                name: "IX_AppointmentSettings_BarberId",
                table: "AppointmentSettings");

            migrationBuilder.DropIndex(
                name: "IX_Appointments_BarberId_Date_StartTime",
                table: "Appointments");

            migrationBuilder.DropColumn(
                name: "BarberId",
                table: "WorkingHours");

            migrationBuilder.DropColumn(
                name: "BarberId",
                table: "BlockedTimeSlots");

            migrationBuilder.DropColumn(
                name: "BarberId",
                table: "BlockedDates");

            migrationBuilder.DropColumn(
                name: "BarberId",
                table: "AppointmentSettings");

            migrationBuilder.DropColumn(
                name: "BarberId",
                table: "Appointments");

            migrationBuilder.CreateIndex(
                name: "IX_WorkingHours_DayOfWeek",
                table: "WorkingHours",
                column: "DayOfWeek",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_BlockedTimeSlots_Date_StartTime",
                table: "BlockedTimeSlots",
                columns: new[] { "Date", "StartTime" });

            migrationBuilder.CreateIndex(
                name: "IX_BlockedDates_Date",
                table: "BlockedDates",
                column: "Date",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Appointments_Date_StartTime",
                table: "Appointments",
                columns: new[] { "Date", "StartTime" },
                unique: true,
                filter: "\"Status\" <> 2");
        }
    }
}
