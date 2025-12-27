import { Component } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { HttpClient } from '@angular/common/http';
import { ErrorMessageDialog } from "../dialogs/error-message-dialog";
import { BlockUiDialog } from '../dialogs/block-ui-dialog';
import { OpenFileHelper } from './open-file-helper';
import { OcrDemoProgressDialog } from '../dialogs/ocr-demo-progress-dialog';
import { OcrResultDownloadDialog } from '../dialogs/ocr-demo-result-download-dialog';
import { WebOcrSettingsJS } from './ocr-settings';


var _ocrDemoComponent: OcrDemoComponent;


@Component({
  selector: 'ocr-demo',
  templateUrl: './ocr-demo.html',
})
export class OcrDemoComponent {

  // Document viewer.
  _docViewer: Vintasoft.Imaging.DocumentViewer.WebDocumentViewerJS | null = null;

  // Helps to open files.
  _openFileHelper: OpenFileHelper | null = null;

  // A web service that allows to recognize text in images.
  _ocrService: Vintasoft.Shared.WebServiceControllerJS | null = null;

  // Dialog that allows to view and change the OCR settings.
  _ocrSettingsDialog: Vintasoft.Imaging.UI.Dialogs.WebUiPropertyGridDialogJS | null = null;
  _ocrSettings: WebOcrSettingsJS | null = null;
  _languages: string[] | null = null;
  _recognitionMode: string = '';
  _recognitionRegionType: string = '';
  _imageBinarizationMode: string = '';
  _resultFileFormat: string = '';
  _resultFileName: string = '';

  // A value indicating whether text recognition is started.
  _isTextRecognitionStarted: boolean = false;

  // A dialog that displays progress of OCR process.
  _ocrProgressDialog: OcrDemoProgressDialog | null = null;

  _imageProcessingCommandSettingsDialog: Vintasoft.Imaging.UI.Dialogs.WebUiPropertyGridDialogJS | null = null;

  // Dialog that allows to block UI.
  _blockUiDialogs: BlockUiDialog[] = [];

  _needOpenPdfFileWithRecognizedText: boolean = false;



  constructor(public modalService: NgbModal, private httpClient: HttpClient) {
    _ocrDemoComponent = this;
  }

  /**
   * Component is initializing.
   */
  ngOnInit() {
    // get identifier of current HTTP session
    this.httpClient.get<any>('api/Session/GetSessionId').subscribe(data => {
      // set the session identifier
      Vintasoft.Shared.WebImagingEnviromentJS.set_SessionId(data.sessionId);

      // specify web services, which should be used by Vintasoft Web Document Viewer
      Vintasoft.Shared.WebServiceJS.defaultFileService = new Vintasoft.Shared.WebServiceControllerJS("vintasoft/api/MyVintasoftFileApi");;
      Vintasoft.Shared.WebServiceJS.defaultImageCollectionService = new Vintasoft.Shared.WebServiceControllerJS("vintasoft/api/MyVintasoftImageCollectionApi");
      Vintasoft.Shared.WebServiceJS.defaultImageService = new Vintasoft.Shared.WebServiceControllerJS("vintasoft/api/MyVintasoftImageApi");
      Vintasoft.Shared.WebServiceJS.defaultImageProcessingService = new Vintasoft.Shared.WebServiceControllerJS("vintasoft/api/MyVintasoftImageProcessingApi");
      Vintasoft.Shared.WebServiceJS.defaultImageProcessingDocCleanupService = new Vintasoft.Shared.WebServiceControllerJS("vintasoft/api/MyVintasoftImageProcessingDocCleanupApi");

      // create the web service for recogining text in images
      this._ocrService = new Vintasoft.Shared.WebServiceControllerJS("vintasoft/api/OcrApi");

      // register new UI elements
      this.__registerNewUiElements();

      // create the document viewer settings
      let docViewerSettings: Vintasoft.Imaging.DocumentViewer.WebDocumentViewerSettingsJS = new Vintasoft.Imaging.DocumentViewer.WebDocumentViewerSettingsJS("documentViewerContainer", "documentViewer");
      // specify that document viewer can upload and add file
      docViewerSettings.set_CanAddFile(true);
      // specify that document viewer can upload image data from URL
      docViewerSettings.set_CanUploadImageFromUrl(true);
      // specify that document viewer should show "Export and download file" button instead of "Download file" button
      docViewerSettings.set_CanExportAndDownloadFile(true);
      docViewerSettings.set_CanDownloadFile(false);
      // specify that document viewer can clear session cache
      docViewerSettings.set_CanClearSessionCache(true);

      // initialize main menu of document viewer
      this.__initMenu(docViewerSettings);

      // initialize side panel of document viewer
      this.__initSidePanel(docViewerSettings);

      // create the document viewer
      this._docViewer = new Vintasoft.Imaging.DocumentViewer.WebDocumentViewerJS(docViewerSettings);

      // subscribe to the "warningOccured" event of document viewer
      Vintasoft.Shared.subscribeToEvent(this._docViewer, "warningOccured", this.__docViewer_warningOccured);
      // subscribe to the asyncOperationStarted event of document viewer
      Vintasoft.Shared.subscribeToEvent(this._docViewer, "asyncOperationStarted", this.__docViewer_asyncOperationStarted);
      // subscribe to the asyncOperationFinished event of document viewer
      Vintasoft.Shared.subscribeToEvent(this._docViewer, "asyncOperationFinished", this.__docViewer_asyncOperationFinished);
      // subscribe to the asyncOperationFailed event of document viewer
      Vintasoft.Shared.subscribeToEvent(this._docViewer, "asyncOperationFailed", this.__docViewer_asyncOperationFailed);

      // get the thumbnail viewer of document viewer
      let thumbnailViewer1: Vintasoft.Imaging.UI.WebThumbnailViewerJS = this._docViewer.get_ThumbnailViewer();
      thumbnailViewer1.set_CanDragThumbnails(true);
      thumbnailViewer1.set_CanNavigateThumbnailsUsingKeyboard(true);
      thumbnailViewer1.set_CanSelectThumbnailsUsingKeyboard(true);
      thumbnailViewer1.set_CanDeleteThumbnailsUsingKeyboard(true);

      // get the image viewer of document viewer
      let imageViewer1: Vintasoft.Imaging.UI.WebImageViewerJS = this._docViewer.get_ImageViewer();
      // specify that image viewer must show images in the single continuous column mode
      imageViewer1.set_DisplayMode(new Vintasoft.Imaging.WebImageViewerDisplayModeEnumJS("SingleContinuousColumn"));
      // specify that image viewer must show images in the fit width mode
      imageViewer1.set_ImageSizeMode(new Vintasoft.Imaging.WebImageSizeModeEnumJS("FitToWidth"));
      // create the progress image
      let progressImage = new Image();
      progressImage.src = "Images/fileUploadProgress.gif";
      // specify that the image viewer must use the progress image for indicating the image loading progress
      imageViewer1.set_ProgressImage(progressImage);

      // subscribe to the focusedIndexChanged event of image viewer
      Vintasoft.Shared.subscribeToEvent(imageViewer1, "focusedIndexChanged", this.__imageViewer_focusedIndexChanged);

      // names of visual tools in composite visual tool
      let visualToolNames: string = "PanTool";
      // if touch device is used
      if (this.__isTouchDevice()) {
        // get zoom tool from document viewer
        let zoomTool: Vintasoft.Imaging.UI.VisualTools.WebVisualToolJS = this._docViewer.getVisualToolById('ZoomTool');
        // specify that zoom tool should not disable context menu
        zoomTool.set_DisableContextMenu(false);

        // add name of zoom tool to the names of visual tools of composite visual tool
        visualToolNames = visualToolNames + ",ZoomTool";
      }
      // get the visual tool, which allows to pan and zoom images in image viewer
      let panTool: Vintasoft.Imaging.UI.VisualTools.WebPanToolJS = this._docViewer.getVisualToolById(visualToolNames);
      // set the visual tool as active visual tool in image viewer
      this._docViewer.set_CurrentVisualTool(panTool);

      this.__initOcrSettingsDialog();

      this._languages = ['English'];
      this._recognitionMode = 'Quality';
      this._recognitionRegionType = 'RecognizePageWithPageSegmentationAndOrientationDetection';
      this._imageBinarizationMode = 'Adaptive';
      this._resultFileFormat = 'Text';
      this._resultFileName = 'ocrResultFile';

      // copy the default file to the uploaded image files directory and open the file
      this._openFileHelper = new OpenFileHelper(this.modalService, this._docViewer, this.__showErrorMessage);
      this._openFileHelper.openDefaultImageFile("OCR.tif");
    });
  }



  // === "OCR" toolbar ===

  /**
   Creates UI panel with OCR functionality.
  */
  __createOcrUiPanel() {
    var label = new Vintasoft.Imaging.UI.UIElements.WebUiLabelElementJS({ "text": "OCR", localizationId: "ocrPanelLabel" });
    var button = new Vintasoft.Imaging.UI.UIElements.WebUiElementContainerJS([label], { cssClass: "vsui-subMenu-icon" });

    // create the button that allows to recognize text on all pages and open PDF file with recognized text
    var recognizeTextFromAllPagesAndOpenResultButton = new Vintasoft.Imaging.UI.UIElements.WebUiButtonJS({
      cssClass: "recognizeTextFromAllPagesAndOpenResultButton",
      title: "Recognize text from all pages and open file with recognized text",
      localizationId: "recognizeTextFromAllPagesAndOpenResultButton",
      onClick: _ocrDemoComponent.__recognizeTextFromAllPagesAndOpenResultButton_clicked
    });

    // create the button that allows to recognize text on all pages and show a dialog with ability to download file with recognized text
    var recognizeTextFromAllPagesAndDownloadResultButton = new Vintasoft.Imaging.UI.UIElements.WebUiButtonJS({
      cssClass: "recognizeTextFromAllPagesAndDownloadResultButton",
      title: "Recognize text from all pages and download file with recognized text",
      localizationId: "recognizeTextFromAllPagesAndDownloadResultButton",
      onClick: _ocrDemoComponent.__recognizeTextFromAllPagesAndDownloadResultButton_clicked
    });

    // create the button that allows to recognize text on focused page and show a dialog with ability to download file with recognized text
    var recognizeTextFromFocusedPageAndDownloadResultButton = new Vintasoft.Imaging.UI.UIElements.WebUiButtonJS({
      cssClass: "recognizeTextFromFocusedPageAndDownloadResultButton",
      title: "Recognize text from focused page and download file with recognized text",
      localizationId: "recognizeTextFromFocusedPageAndDownloadResultButton",
      onClick: _ocrDemoComponent.__recognizeTextFromFocusedPageAndDownloadResultButton_clicked
    });

    // create the button that allows to recognize text in region on focused page and show a dialog with ability to download file with recognized text
    var recognizeTextFromRegionOfFocusedPageAndDownloadResultButton = new Vintasoft.Imaging.UI.UIElements.WebUiButtonJS({
      cssClass: "recognizeTextFromRegionOfFocusedPageAndDownloadResultButton",
      title: "Recognize text from region of focused page and download file with recognized text",
      localizationId: "recognizeTextFromRegionOfFocusedPageAndDownloadResultButton",
      onClick: _ocrDemoComponent.__recognizeTextFromRegionOfFocusedPageAndDownloadResultButton_clicked
    });

    // create the button that allows to start the asynchronous barcode recognition process
    var ocrSettingsButton = new Vintasoft.Imaging.UI.UIElements.WebUiButtonJS({
      cssClass: "ocrSettingsButton",
      title: "OCR settings",
      localizationId: "ocrSettingsButton",
      onClick: _ocrDemoComponent.__ocrSettingsButton_clicked
    });

    // create "OCR" toolbar
    return new Vintasoft.Imaging.UI.Panels.WebUiPanelJS(
      [recognizeTextFromAllPagesAndOpenResultButton, recognizeTextFromAllPagesAndDownloadResultButton,
        recognizeTextFromFocusedPageAndDownloadResultButton, recognizeTextFromRegionOfFocusedPageAndDownloadResultButton, ocrSettingsButton,
        Vintasoft.Imaging.UI.UIElements.WebUiElementsFactoryJS.createElementById("rectangularSelectionToolButton")],
      { cssClass: "vsui-subMenu-contentPanel" }, button);
  }

  /**
   "Recognize text from all pages and download file with recognized text" button is clicked.
   */
  __recognizeTextFromAllPagesAndOpenResultButton_clicked(event: object, uiElement: Vintasoft.Imaging.UI.UIElements.WebUiBrElementJS) {
    // specify that PDF document with text recognition result must be opened in viewer
    _ocrDemoComponent._needOpenPdfFileWithRecognizedText = true;
    // recognize text from all pages
    _ocrDemoComponent.__recognizeText(null, null);
  }

  /**
   "Recognize text from all pages and download file with recognized text" button is clicked.
   */
  __recognizeTextFromAllPagesAndDownloadResultButton_clicked(event: object, uiElement: Vintasoft.Imaging.UI.UIElements.WebUiBrElementJS) {
    // recognize text from all pages
    _ocrDemoComponent.__recognizeText(null, null);
  }

  /**
   "Recognize text from focused page and download file with recognized text" button is clicked.
   */
  __recognizeTextFromFocusedPageAndDownloadResultButton_clicked(event: object, uiElement: Vintasoft.Imaging.UI.UIElements.WebUiBrElementJS) {
    var docViewer = uiElement.get_RootControl() as Vintasoft.Imaging.DocumentViewer.WebDocumentViewerJS;
    if (docViewer != null) {
      var imageViewer = docViewer.get_ImageViewer();
      // get index of focused page
      var focusedPageIndex = imageViewer.get_FocusedIndex();

      // recognize text from focused page
      _ocrDemoComponent.__recognizeText([focusedPageIndex], null);
    }
  }

  /**
   "Recognize text from region of focused page and download file with recognized text" button is clicked.
   */
  __recognizeTextFromRegionOfFocusedPageAndDownloadResultButton_clicked(event: object, uiElement: Vintasoft.Imaging.UI.UIElements.WebUiBrElementJS) {
    let docViewer: Vintasoft.Imaging.DocumentViewer.WebDocumentViewerJS = uiElement.get_RootControl() as Vintasoft.Imaging.DocumentViewer.WebDocumentViewerJS;
    if (docViewer != null) {
      let imageViewer: Vintasoft.Imaging.UI.WebImageViewerJS = docViewer.get_ImageViewer();
      // get index of focused page
      let focusedPageIndex: number = imageViewer.get_FocusedIndex();

      let imageRegion = null;
      // get visual tool
      let visualTool: Vintasoft.Imaging.UI.VisualTools.WebVisualToolJS = imageViewer.get_VisualTool();
      // if tool exists and tool is Rectangular selection
      if (visualTool != null && visualTool.get_Name() === "RectangularSelection") {
        let rectangularSelectionTool: Vintasoft.Imaging.UI.VisualTools.WebRectangularSelectionToolJS = visualTool as Vintasoft.Imaging.UI.VisualTools.WebRectangularSelectionToolJS;
        // get the selection region
        let selectionRect: any = rectangularSelectionTool.get_Rectangle();
        // if selection region is not empty
        if (selectionRect.width !== 0 && selectionRect.height !== 0) {
          // create object that contains information about image region for text recognition
          imageRegion = {
            type: "Text",
            x: Math.ceil(selectionRect.x),
            y: Math.ceil(selectionRect.y),
            width: Math.ceil(selectionRect.width),
            height: Math.ceil(selectionRect.height)
          };
        }
      }

      // if selection region is empty
      if (imageRegion == null) {
        _ocrDemoComponent.__showErrorMessage("Please select region on image using rectangular selection.");
        return;
      }

      // recognize text from image region of focused page
      _ocrDemoComponent.__recognizeText([focusedPageIndex], imageRegion);
    }
  }

  /**
   "OCR settings" button is clicked.
   */
  __ocrSettingsButton_clicked(event: object, uiElement: Vintasoft.Imaging.UI.UIElements.WebUiBrElementJS) {
    _ocrDemoComponent._ocrSettingsDialog?.show();
  }

  /**
   Initializes OcrSettingsDialog.
  */
  __initOcrSettingsDialog() {
    WebOcrSettingsJS.initOcrLanguages(_ocrDemoComponent._ocrService, function () {
      _ocrDemoComponent._ocrSettings = new WebOcrSettingsJS();
      let blackList: string[] = [];
      // create the property grid with information about OCR settings
      var propertyGrid = new Vintasoft.Shared.WebPropertyGridJS(_ocrDemoComponent._ocrSettings, "", "", blackList);

      // create dialog that allows to change OCR settings
      _ocrDemoComponent._ocrSettingsDialog = new Vintasoft.Imaging.UI.Dialogs.WebUiPropertyGridDialogJS(
        propertyGrid,
        {
          title: "OCR settings",
          localizationId: "ocrSettingsDialog",
          css: { height: '300px' }
        });

      _ocrDemoComponent._docViewer?.get_Items().addItem(_ocrDemoComponent._ocrSettingsDialog);
    })
  }



  // === Recognize text ===

  /**
   Sends an asynchronous request for text recognition.
  */
  __recognizeText(pageIndexes: number[] | null, imageRegion: any) {
    if (_ocrDemoComponent._docViewer == null || _ocrDemoComponent._ocrService == null)
      return;

    let images: Vintasoft.Shared.WebImageCollectionJS = _ocrDemoComponent._docViewer.get_ImageViewer().get_Images();
    // if there are no images
    if (images.get_Count() == 0) {
      // exit
      return;
    }
    // if text recognition is started already
    if (_ocrDemoComponent._isTextRecognitionStarted) {
      alert("Text recognition is started already.");
      return;
    }

    // if empty page indexes
    if (pageIndexes == null) {
      pageIndexes = [];
      // add all pages as page indexes
      for (let i = 0; i < images.get_Count(); i++) {
        pageIndexes.push(i);
      }
    }

    // infos about page and recognition regions.
    let ocrPageInfos = [];
    for (let i = 0; i < pageIndexes.length; i++) {
      // if bad index
      if (pageIndexes[i] < 0 || pageIndexes[i] >= images.get_Count())
        continue;

      // get image
      let image = images.getImage(pageIndexes[i]);
      // get image file
      let source = image.get_Source();

      // info about image
      let imageInfo = { fileInfo: { id: source.get_ImageId(), password: source.get_Password() }, pageIndex: image.get_PageIndex() };
      let imageRegions: any[] = [];
      if (imageRegion != null) {
        imageRegions = [imageRegion];
      }

      ocrPageInfos.push({ imageInfo: imageInfo, imageRegions: imageRegions });
    }

    let settings = _ocrDemoComponent._ocrSettings;

    let languageEnums = settings?._languages.toArray();
    let languages = [];
    for (let i = 0; i < languageEnums.length; i++) {
      languages.push(languageEnums[i].toString());
    }

    let resultFileFormat = settings?.get_ResultFileFormat().valueOf();
    // if PDF document with text recognition result must be opened in viewer
    if (_ocrDemoComponent._needOpenPdfFileWithRecognizedText) {
      // use PDF format
      resultFileFormat = 2;
    }

    // create parameters for web request
    let requestParams = {
      type: 'POST',
      data: {
        ocrPageInfos: ocrPageInfos,
        languages: languages,
        recognitionRegionType: settings?.get_RecognitionRegionType().valueOf(),
        binarization: settings?.get_ImageBinarizationMode().valueOf(),
        recognitionMode: settings?.get_RecognitionMode().valueOf(),
        resultFileFormat: resultFileFormat,
        resultFileName: settings?.get_ResultFileName()
      }
    }
    // create the web request for text recognition
    let request: Vintasoft.Shared.WebRequestJS = new Vintasoft.Shared.WebRequestJS("RecognizeText", _ocrDemoComponent.__recognizeText_started, _ocrDemoComponent.__recognizeText_error, requestParams);
    // send the request to the OCR web service
    _ocrDemoComponent._ocrService.sendRequest(request);
  }

  /**
   Text recognition is started.
  */
  __recognizeText_started() {
    // specify that text recognition is started
    _ocrDemoComponent._isTextRecognitionStarted = true;

    _ocrDemoComponent._ocrProgressDialog = new OcrDemoProgressDialog(_ocrDemoComponent.modalService);
    _ocrDemoComponent._ocrProgressDialog.abortRecognition = _ocrDemoComponent.__abortRecognition;

    // show dialog that displays progress of text recognition process
    _ocrDemoComponent._ocrProgressDialog.open();

    // request the text recognition status
    _ocrDemoComponent.__requestRecognitionStatus();
  }

  /**
   Text recognition is failed.
  */
  __recognizeText_error(data: object) {
    _ocrDemoComponent.__showErrorMessage(data);
  }

  /**
   Sends an asynchronous request for getting information about text recognition.
  */
  __requestRecognitionStatus() {
    if (_ocrDemoComponent._ocrService == null)
      return;

    // create the parameters for web request
    let requestParams: object = {
      type: 'POST',
      data: {}
    }
    // create the web request for getting information about text recognition
    let request: Vintasoft.Shared.WebRequestJS = new Vintasoft.Shared.WebRequestJS("GetRecognitionStatus", _ocrDemoComponent.__getRecognitionStatus_success, _ocrDemoComponent.__getRecognitionStatus_error, requestParams);
    // send the request to the OCR web service
    _ocrDemoComponent._ocrService.sendRequest(request);
  }

  /**
   Sends an asynchronous request for aborting text recognition.
  */
  __abortRecognition() {
    if (_ocrDemoComponent._ocrService == null)
      return;

    // if text recognition is started
    if (_ocrDemoComponent._isTextRecognitionStarted) {
      // create the parameters for web request
      let requestParams: any = {
        type: 'POST',
        data: {}
      }
      // create the web request for aborting text recognition
      let request: Vintasoft.Shared.WebRequestJS = new Vintasoft.Shared.WebRequestJS("AbortRecognition", _ocrDemoComponent.__abortRecognition_success, _ocrDemoComponent.__abortRecognition_error, requestParams);
      // send the request to the OCR web service
      _ocrDemoComponent._ocrService.sendRequest(request);
    }
  }

  __abortRecognition_success() {
  }

  __abortRecognition_error() {
  }

  /**
   Request for getting status of text recognizing is executed successfully.
  */
  __getRecognitionStatus_success(data: any) {
    if (_ocrDemoComponent._ocrProgressDialog == null)
      return;

    let status = data.status;

    // show the current status of text recognition

    let description: string = status.description;

    let pageCount: number = status.pageCount;
    let currentPage: number = status.currentPageIndex + 1;

    // update progress in OCR progress dialog
    _ocrDemoComponent._ocrProgressDialog.progress(status.progress, description, currentPage, pageCount);

    // if text recognition is NOT finished AND NOT aborted
    if (status.description !== "Finished" && status.description !== "Aborted") {
      // send new request for getting text recognition status after 250 milliseconds
      setTimeout(_ocrDemoComponent.__requestRecognitionStatus, 250);
    }
    // if text recognition is finished OR aborted
    else {
      // specify that text recognition is NOT started
      _ocrDemoComponent._isTextRecognitionStarted = false;

      // close the OCR progress dialog
      _ocrDemoComponent._ocrProgressDialog.closeDialog();

      // if text recognition is aborted
      if (status.errorMessage != null) {
        // show the error
        _ocrDemoComponent.__showErrorMessage(status);
      }
      // if text recognition is finished successfully
      else if (status.pathToResults != null) {
        console.log("Text recognition result:");
        console.log("=====");
        console.log(status.recognizedText);
        console.log("=====");

        // if PDF document with text recognition result must be opened in viewer
        if (_ocrDemoComponent._needOpenPdfFileWithRecognizedText) {
          // disable
          _ocrDemoComponent._needOpenPdfFileWithRecognizedText = false;

          _ocrDemoComponent.__openRecognizedFile(status.pathToResults);
        }
        // if text recognition result must be downloaded as a file
        else {
          // open dialog with the results of text recognition
          _ocrDemoComponent.__openRecognitionResultDialog(status.pathToResults);
        }
      }
    }
  }

  /**
   Request for getting status of text recognizing is failed.
  */
  __getRecognitionStatus_error(data: object) {
    _ocrDemoComponent.__showErrorMessage(data);
  }




  // === Text recognition results ===

  /**
   Opens a dialog window with results of text recognition.
  */
  __openRecognitionResultDialog(url: string) {
    let dlg: OcrResultDownloadDialog = new OcrResultDownloadDialog(_ocrDemoComponent.modalService);
    dlg.url = url;
    dlg.open();
  }

  /**
   Set text selection tool is file opened successfully.
  */
  __openFile_success(data: object) {
    if (_ocrDemoComponent._docViewer != null) {
      let textSelectionTool = _ocrDemoComponent._docViewer.getVisualToolById("TextSelectionTool");
      _ocrDemoComponent._docViewer.set_CurrentVisualTool(textSelectionTool);
    }
  }

  /**
   Opens PDF document with text recognition result in viewer.
  */
  __openRecognizedFile(url: string) {

    if (_ocrDemoComponent._docViewer != null) {
      // get file name from url
      var fileName = url.substring(url.lastIndexOf('/') + 1);
      // open file
      _ocrDemoComponent._docViewer.get_ImageViewer().get_Images().openFile(fileName, _ocrDemoComponent.__openFile_success);
    }
  }



  // === "Tools" toolbar ===

  /**
   Creates UI button for activating the visual tool, which allows to pan images in image viewer.
  */
  __createPanToolButton() {
    // if touch device is used
    if (_ocrDemoComponent.__isTouchDevice()) {
      return new Vintasoft.Imaging.UI.UIElements.WebUiVisualToolButtonJS({
        cssClass: "vsdv-tools-panButton",
        title: "Pan, Zoom",
        localizationId: "panToolButton"
      }, "PanTool,ZoomTool");
    }
    else {
      return new Vintasoft.Imaging.UI.UIElements.WebUiVisualToolButtonJS({
        cssClass: "vsdv-tools-panButton",
        title: "Pan",
        localizationId: "panToolButton"
      }, "PanTool");
    }
  }

  /**
   Creates UI button for activating the visual tool, which allows to select text and work with annotations in image viewer.
  */
  __createTextSelectionToolButton() {
    return new Vintasoft.Imaging.UI.UIElements.WebUiVisualToolButtonJS({
      cssClass: "vsdv-tools-textSelectionToolButton",
      title: "Text selection",
      localizationId: "TextSelectionToolButton"
    }, "TextSelectionTool");
  }



  // === Init UI ===

  /**
   * Registers custom UI elements in "WebUiElementsFactoryJS".
   */
  __registerNewUiElements() {
    // register custom "Image processing" panel in web UI elements factory
    Vintasoft.Imaging.UI.UIElements.WebUiElementsFactoryJS.registerElement("imageProcessingPanel", this.__createCustomImageProcessingPanel);

    // register the "OCR" panel in web UI elements factory
    Vintasoft.Imaging.UI.UIElements.WebUiElementsFactoryJS.registerElement("ocrMenuPanel", this.__createOcrUiPanel);

    // register the "Pan" button in web UI elements factory
    Vintasoft.Imaging.UI.UIElements.WebUiElementsFactoryJS.registerElement("panToolButton", this.__createPanToolButton);
    // register the "Text selection" button in web UI elements factory
    Vintasoft.Imaging.UI.UIElements.WebUiElementsFactoryJS.registerElement("textSelectionToolButton", this.__createTextSelectionToolButton);
  }

  /**
   * Initializes main menu of document viewer.
   * @param docViewerSettings Settings of document viewer.
   */
  __initMenu(docViewerSettings: Vintasoft.Imaging.DocumentViewer.WebDocumentViewerSettingsJS) {
    // get items of document viewer
    let items: Vintasoft.Imaging.UI.UIElements.WebUiElementCollectionJS = docViewerSettings.get_Items();

    let uploadAndOpenFileButton: Vintasoft.Imaging.UI.UIElements.WebUiUploadFileButtonJS = items.getItemByRegisteredId("uploadAndOpenFileButton") as Vintasoft.Imaging.UI.UIElements.WebUiUploadFileButtonJS;
    if (uploadAndOpenFileButton != null)
      uploadAndOpenFileButton.set_FileExtensionFilter(".bmp, .cur, .gif, .ico, .jpg, .jpeg, .jls, .pbm, .pcx, .pdf, .png, .tga, .tif, .tiff");

    let uploadAndAddFileButton: Vintasoft.Imaging.UI.UIElements.WebUiUploadFileButtonJS = items.getItemByRegisteredId("uploadAndAddFileButton") as Vintasoft.Imaging.UI.UIElements.WebUiUploadFileButtonJS;
    if (uploadAndAddFileButton != null)
      uploadAndAddFileButton.set_FileExtensionFilter(".bmp, .cur, .gif, .ico, .jpg, .jpeg, .jls, .pbm, .pcx, .pdf, .png, .tga, .tif, .tiff");

    // get the main menu of document viewer
    var mainMenu: Vintasoft.Imaging.UI.Panels.WebUiPanelContainerJS = items.getItemByRegisteredId("mainMenu") as Vintasoft.Imaging.UI.Panels.WebUiPanelContainerJS;
    // if main menu is found
    if (mainMenu != null) {
      // get items of main menu
      var mainMenuItems = mainMenu.get_Items();

      // add OCR menu to the main menu
      mainMenuItems.addItem("ocrMenuPanel");
    }

    // get the "Visual tools" menu panel
    var toolsSubmenu: Vintasoft.Imaging.UI.Panels.WebUiPanelContainerJS = items.getItemByRegisteredId("visualToolsToolbarPanel") as Vintasoft.Imaging.UI.Panels.WebUiPanelContainerJS;
    // if menu panel is found
    if (toolsSubmenu != null) {
      let toolsSubmenuItems = toolsSubmenu.get_Items();

      toolsSubmenuItems.addItem("textSelectionToolButton");
    }
  }

  /**
   * Initializes side panel of document viewer.
   * @param docViewerSettings Settings of document viewer.
   */
  __initSidePanel(docViewerSettings: Vintasoft.Imaging.DocumentViewer.WebDocumentViewerSettingsJS) {
    // get items of document viewer
    let items: Vintasoft.Imaging.UI.UIElements.WebUiElementCollectionJS = docViewerSettings.get_Items();

    let sidePanel: Vintasoft.Imaging.UI.Panels.WebUiSidePanelJS = items.getItemByRegisteredId("sidePanel") as Vintasoft.Imaging.UI.Panels.WebUiSidePanelJS;
    if (sidePanel != null) {
      let sidePanelItems = sidePanel.get_PanelsCollection();

      sidePanelItems.addItem("imageProcessingPanel");
      let processingPanel: Vintasoft.Imaging.UI.Panels.WebUiImageProcessingPanelJS = items.getItemByRegisteredId("imageProcessingPanel") as Vintasoft.Imaging.UI.Panels.WebUiImageProcessingPanelJS;
      if (processingPanel != null) {
        Vintasoft.Shared.subscribeToEvent(processingPanel, "settingsButtonClicked", this.__imageProcessingPanel_settingsButtonClicked);
      }

      sidePanelItems.addItem("textSelectionPanel");

      var textSearchPanel: Vintasoft.Imaging.UI.Panels.WebUiTextSearchPanelJS = Vintasoft.Imaging.UI.UIElements.WebUiElementsFactoryJS.createElementById("textSearchPanel") as Vintasoft.Imaging.UI.Panels.WebUiTextSearchPanelJS;
      if (textSearchPanel != null) {
        textSearchPanel.set_CreatePageResultHeaderContentCallback(this.__createPageSearchResultHeaderContent);
      }
      sidePanelItems.addItem(textSearchPanel);
    }

    // get the thumbnail viewer panel of document viewer
    var thumbnailViewerPanel = items.getItemByRegisteredId("thumbnailViewerPanel");
    // if panel is found
    if (thumbnailViewerPanel != null)
      // subscribe to the "actived" event of the thumbnail viewer panel of document viewer
      Vintasoft.Shared.subscribeToEvent(thumbnailViewerPanel, "activated", this.__thumbnailsPanelActivated);
  }

  /**
   Returns UI elements, which will display information image page search result.
   @param {any} image Image, where text was searched.
   @param {any} imageIndex The number of pages, which have already been processed.
   @param {any} searchResults Search result.
  */
  __createPageSearchResultHeaderContent(image: any, imageIndex: any, searchResults: any) {
    return [new Vintasoft.Imaging.UI.UIElements.WebUiLabelElementJS({
      text: Vintasoft.Shared.VintasoftLocalizationJS.getStringConstant("vsui-textSearchPanel-pageLabel") + " #" + (imageIndex + 1),
      css: { cursor: "pointer" }
    })];
  }

  /**
   * Thumbnail viewer panel of document viewer is actived.
   * @param event
   * @param eventArgs
   */
  __thumbnailsPanelActivated(event: any, eventArgs: any) {
    let uiElement: Vintasoft.Imaging.UI.UIElements.WebUiElementJS = event.target;
    let docViewer: Vintasoft.Imaging.DocumentViewer.WebDocumentViewerJS = uiElement.get_RootControl() as Vintasoft.Imaging.DocumentViewer.WebDocumentViewerJS;

    let thumbnailViewer: Vintasoft.Imaging.UI.WebThumbnailViewerJS = docViewer.get_ThumbnailViewer();
    if (thumbnailViewer != null) {
      // create the progress image
      let progressImage = new Image();
      progressImage.src = "Images/fileUploadProgress.gif";

      // specify that the thumbnail viewer must use the progress image for indicating the thumbnail loading progress
      thumbnailViewer.set_ProgressImage(progressImage);

      // additional bottom space for text with page number under thumbnail
      let textCaptionHeight = 18;
      let padding: any = thumbnailViewer.get_ThumbnailPadding();
      padding[2] += textCaptionHeight
      thumbnailViewer.set_ThumbnailPadding(padding);
      thumbnailViewer.set_DisplayThumbnailCaption(true);
    }
  }



  // === Image processing ===

  __createCustomImageProcessingPanel() {
    var button = new Vintasoft.Imaging.UI.UIElements.WebUiButtonJS({
      cssClass: "vsdv-sidePanel-imageProcessingPanelButton",
      title: "Image processing",
      localizationId: "showPanelButton"
    });
    var element = new Vintasoft.Imaging.UI.Panels.WebUiImageProcessingPanelJS(
      {
        size: 25,
        cssClass: "vsui-sidePanel-content vsdv-sidePanel-imageProcessingPanel",
        localizationId: "imageProcessingPanel",
        commandNames: ["AutoInvert", "HalftoneRemoval", "BorderClear", "HolePunchRemoval", "LineRemoval", "Despeckle", "Deskew", "AutoTextOrientation"]
      },
      button
    );
    return element;
  }

  /**
   The "Settings" button in image processing panel is clicked.
   @param {object} event Event.
   @param {object} command Selected image processing command.
  */
  __imageProcessingPanel_settingsButtonClicked(event: object, command: Vintasoft.Imaging.ImageProcessing.WebImageProcessingCommandBaseJS) {
    if (command != null) {
      if (_ocrDemoComponent._docViewer == null)
        return;

      // if previous image processing dialog exists
      if (_ocrDemoComponent._imageProcessingCommandSettingsDialog != null) {
        // remove dialog from web document viewer
        _ocrDemoComponent._docViewer.get_Items().removeItem(_ocrDemoComponent._imageProcessingCommandSettingsDialog);
        // clear link to dialog
        _ocrDemoComponent._imageProcessingCommandSettingsDialog = null;
      }

      // create the property grid for image processing command
      var propertyGrid = new Vintasoft.Shared.WebPropertyGridJS(command);

      // create the image processing dialog
      _ocrDemoComponent._imageProcessingCommandSettingsDialog = new Vintasoft.Imaging.UI.Dialogs.WebUiPropertyGridDialogJS(
        propertyGrid,
        {
          title: "Image processing command settings",
          cssClass: "vsui-dialog imageProcessingSettings",
          localizationId: "imageProcessingSettingsDialog"
        });
      // add dialog to the web document viewer
      _ocrDemoComponent._docViewer.get_Items().addItem(_ocrDemoComponent._imageProcessingCommandSettingsDialog);

      // show the dialog
      _ocrDemoComponent._imageProcessingCommandSettingsDialog.show();
    }
  }



  // === Image viewer events ===

  __imageViewer_focusedIndexChanged() {
    if (_ocrDemoComponent._docViewer == null)
      return;

    // get visual tool of image viewer
    let visualTool: Vintasoft.Imaging.UI.VisualTools.WebVisualToolJS = _ocrDemoComponent._docViewer.get_ImageViewer().get_VisualTool();
    // if visual tool is WebHighlightToolJS and it highlights barcode recognition results
    if (visualTool != null && (visualTool instanceof Vintasoft.Imaging.UI.VisualTools.WebHighlightToolJS)) {
      // clear visual tool in image viewer
      _ocrDemoComponent._docViewer.clearCurrentVisualTool();
    }
  }



  // === Document viewer events ===

  /**
   * Warning is occured in document viewer.
   * @param event
   * @param message
   */
  __docViewer_warningOccured(event: any, eventArgs: any) {
    _ocrDemoComponent.__showErrorMessage(eventArgs.message);
  }

  /**
   * Asynchronous operation is started in document viewer.
   * @param event
   * @param data
   */
  __docViewer_asyncOperationStarted(event: object, data: any) {
    // get description of asynchronous operation
    let message: string = data.description;

    // if image is prepared for printing
    if (message === "Image prepared to print") {
      // do not block UI when images are preparing for printing
    }
    else {
      // block UI
      _ocrDemoComponent.__blockUI(data.description);
    }
  }

  /**
   * Asynchronous operation is finished in document viewer.
   * @param event
   * @param data
   */
  __docViewer_asyncOperationFinished(event: object, data: any) {
    // get description of asynchronous operation
    let description: string = data.description;

    // unblock UI
    _ocrDemoComponent.__unblockUI(description);
  }

  /**
   * Asynchronous operation is failed in document viewer.
   * @param event
   * @param data
   */
  __docViewer_asyncOperationFailed(event: object, data: any) {
    // get description of asynchronous operation
    let description: string = data.description;

    // unblock UI
    _ocrDemoComponent.__unblockUI(description);

    // get additional information about asynchronous operation
    let additionalInfo: any = data.data;
    // if additional information exists
    if (additionalInfo != null) {
      // show error message
      _ocrDemoComponent.__showErrorMessage(additionalInfo);
    }
    // if additional information does NOT exist
    else {
      // show error message
      _ocrDemoComponent.__showErrorMessage(description + ": unknown error.");
    }
  }



  // === Utils ===

  /**
   * Blocks the UI. 
   * @param text Message that describes why UI is blocked.
   */
  __blockUI(text: string) {
    let blockUiDialog = new BlockUiDialog(_ocrDemoComponent.modalService);
    blockUiDialog.message = text;
    blockUiDialog.open();

    _ocrDemoComponent._blockUiDialogs.push(blockUiDialog);
  }

  /**
   * Unblocks the UI.
   * @param text Message that describes why UI is blocked.
  */
  __unblockUI(text: string) {
    if (_ocrDemoComponent._blockUiDialogs.length == 0)
      return;

    for (let i = 0; i < _ocrDemoComponent._blockUiDialogs.length; i++) {
      let blockUiDialog = _ocrDemoComponent._blockUiDialogs[i];

      if (text == "") {
        blockUiDialog.close();
        _ocrDemoComponent._blockUiDialogs.splice(0, 1);
        i--;
      }
      else {
        if (blockUiDialog.message == text) {
          blockUiDialog.close();
          _ocrDemoComponent._blockUiDialogs.splice(i, 1);
          break;
        }
      }
    }
  }

  /**
   * Shows an error message.
   * @param data Information about error.
   */
  __showErrorMessage(data: any) {
    _ocrDemoComponent.__unblockUI("");

    let dlg: ErrorMessageDialog = new ErrorMessageDialog(_ocrDemoComponent.modalService);
    dlg.errorData = data;
    dlg.open();
  }

  /**
   Returns a value indicating whether touch device is used.
  */
  __isTouchDevice() {
    return navigator.maxTouchPoints > 0;
  }

}
