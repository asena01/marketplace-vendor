<div
  [ngClass]="{
    'hover-mode-head': isHovered(),
    'chosen-mode': isSelected(),
  }"
  (mouseenter)="onRowHover(transaction()); openPopover(transaction().inboundMessage.id)"
  (mouseleave)="onRowMouseLeave(); closePopover(transaction().inboundMessage.id)"
  class="message-box left-message full-height"
  #leftMessageBox
>
  @if (
    isNewErrorDisplayEnabled &&
    (transaction().inboundMessage?.status.state | messageFeed2Status) !== undefined &&
    isRoutingIssue(transaction().inboundMessage?.status.state)
  ) {
    <div
      [ngbPopover]="errorDetailsPopoverContent"
      [attr.data-message-id]="transaction().inboundMessage.id"
      popoverClass="popover-actionable"
      #errorDetailsPopovers="ngbPopover"
      triggers="manual"
      [autoClose]="false"
      container="body"
      placement="bottom"
      [positionTarget]="leftMessageBox"
    ></div>
    <ng-template #errorDetailsPopoverContent>
      <sf-message-feed-error-popover
        [transaction]="transaction()"
        [inboundMessage]="transaction().inboundMessage"
        [messageBoxType]="MessageBoxType.INBOUND"
        (closePopover)="closePopover(transaction().inboundMessage.id)"
      ></sf-message-feed-error-popover>
    </ng-template>
  }
  <div
    class="h-100 p-1 d-flex"
    (click)="onRowClick(transaction(), selectedMessageIndex())"
  >
    <div class="d-flex">
      @if (transaction().inboundMessage.hasAttachments) {
        <sf-icon-attach></sf-icon-attach>
      }
      <div class="message-box-text mb-0">
        <sf-message-feed2-endpoint-name
          [endpointName]="transaction().inboundMessage.endpointName"
          [entityType]="transaction().inboundMessage.entityType"
          [endpoints]="endpoints()"
          [reprocessed]="transaction().inboundMessage?.reprocessed"
        >
        </sf-message-feed2-endpoint-name>
        <span [ngClass]="transaction().inboundMessage.entityId ? '' : 'text-yellow'">
          :
          {{
            transaction().inboundMessage.entityId
              ? transaction().inboundMessage.entityId
              : 'N/A'
          }}
        </span>
        @if (
          isNewErrorDisplayEnabled &&
          (transaction().inboundMessage?.status.state | messageFeed2Status) !== undefined
        ) {
          <div class="outbound-message-error">
            <div class="d-flex align-items-center">
              <div
                sfIcon
                iconName="error"
                iconSize="xs"
                iconType="helper"
                class="p-0 me-1"
              ></div>
              <span class="productive-h5">
                {{
                  transaction().inboundMessage?.status.state ===
                  StageState.NO_MATCHING_ROUTING_RULE
                    ? 'No matching routing rule'
                    : 'Received Faulty'
                }}
              </span>
            </div>
          </div>
        }
      </div>
    </div>
    <div class="ms-auto d-flex">
      @if (!isNewErrorDisplayEnabled) {
        <sf-message-feed2-faulty-icon
          [showFaultIcon]="
            (transaction().inboundMessage?.status.state | messageFeed2Status) !==
            undefined
          "
          [iconType]="transaction().inboundMessage?.status.state | messageFeed2Status"
          [status]="transaction().inboundMessage?.status"
          [iconName]="'error'"
          [placement]="'top'"
        >
        </sf-message-feed2-faulty-icon>
      }
      <ng-container>
        <div class="ps-0" [sfHideIfMissingPermission]="'modify'">
          <div
            (click)="$event.stopPropagation()"
            placement="bottom-right"
            ngbDropdown
            #settingDrop="ngbDropdown"
            class="ps-1"
            container="body"
            (open)="closePopover(transaction().inboundMessage.id)"
          >
            <button
              class="btn btn-link btn-more options-dropdown"
              id="inboundMessageOptionsDropdown"
              ngbDropdownToggle
              placement="bottom"
              ngbTooltip="Options"
              [disabled]="isCloning()"
            >
              @if (isCloning()) {
                <div sfIcon iconName="loading" iconSize="xs" class="icon-display"></div>
              } @else {
                <sf-icon-more
                  [width]="18"
                  [height]="18"
                  [fill]="settingDrop.isOpen() ? '#00b3e3' : '#6f6f6e'"
                >
                </sf-icon-more>
              }
            </button>
            <div ngbDropdownMenu aria-labelledby="settingDropdown">
              @if ((transaction().creationDate | dateDurationCount: 'days') <= 29) {
                <button
                  class="dropdown-item"
                  [sfHideIfMissingPermission]="'modify'"
                  (click)="reprocessInboundMessage()"
                >
                  Reprocess Inbound Message
                </button>
              }
              @if (inboundSimulatorEnabled) {
                <button
                  [sfHideIfMissingPermission]="'modify'"
                  class="dropdown-item"
                  (click)="cloneToSimulatorAction()"
                  [disabled]="isCloning()"
                >
                  Clone to simulator
                </button>
              }
            </div>
          </div>
        </div>
      </ng-container>
    </div>
  </div>
</div>
